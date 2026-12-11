import type { AiResponse } from '../../ai'
import type { ChatMessage } from './prompts'

const DEFAULT_MODEL = 'gpt-4o-mini'
const DEFAULT_BASE_URL = 'https://api.openai.com/v1'
const TIMEOUT_MS = 90_000 // local models on a CPU can be slow
const MAX_OUTPUT_TOKENS = 900
/** Reasoning models spend part of the budget on thinking before they write anything. */
const MAX_OUTPUT_TOKENS_REASONING = 4000

/** Why a request failed, in terms the route can turn into an honest message for the user. */
export class AiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

/** A key is needed for hosted providers; a local server (Ollama, LM Studio) only needs OPENAI_BASE_URL. */
const HF_BASE_URL = 'https://router.huggingface.co/v1'
const HF_DEFAULT_MODEL = 'meta-llama/Llama-3.1-8B-Instruct'

/** Which provider to call. OPENAI_* wins; a HUGGINGFACE_API_KEY alone uses Hugging Face's OpenAI-compatible router. */
function providerConfig() {
  const env = process.env
  const openaiKey = env.OPENAI_API_KEY?.trim()
  const openaiUrl = env.OPENAI_BASE_URL?.trim()
  if (openaiKey || openaiUrl) {
    return { apiKey: openaiKey, baseUrl: (openaiUrl || DEFAULT_BASE_URL).replace(/\/+$/, ''), model: env.OPENAI_MODEL?.trim() || DEFAULT_MODEL }
  }
  const hfKey = env.HUGGINGFACE_API_KEY?.trim()
  if (hfKey) {
    // Text-to-text models such as flan-t5 cannot chat, so only use HUGGINGFACE_MODEL when it is a chat model.
    const hfModel = env.HUGGINGFACE_MODEL?.trim()
    const model = hfModel && !/(^|\/)(flan|t5|bart)/i.test(hfModel) && !/\/(flan|t5|bart)/i.test(hfModel) ? hfModel : HF_DEFAULT_MODEL
    return { apiKey: hfKey, baseUrl: HF_BASE_URL, model }
  }
  return null
}

export const isAiConfigured = () => providerConfig() !== null

const cleanLine = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/** Models answer in a code fence or with a sentence around the JSON often enough to be worth handling. */
function extractJson(content: string): string {
  const trimmed = content.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  if (fenced) return fenced[1]
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')
  return start !== -1 && end > start ? trimmed.slice(start, end + 1) : trimmed
}

/** Reads the model's JSON reply and keeps only the two fields we asked for. */
export function parseModelReply(content: string, { feedback = false } = {}): AiResponse {
  let parsed: unknown
  const json = extractJson(content)
  try {
    parsed = JSON.parse(json)
  } catch {
    try {
      // Some models put real line breaks inside the JSON strings; escape them and try once more.
      parsed = JSON.parse(json.replace(/\r?\n/g, '\\n').replace(/\t/g, '\\t'))
    } catch {
      throw new AiError('The AI reply could not be read.', 502)
    }
  }

  const reply = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {}
  const text = typeof reply.text === 'string' ? reply.text.replace(/\r\n/g, '\n').trim().slice(0, 4000) : ''
  const notes = Array.isArray(reply.notes) ? reply.notes.map(note => cleanLine(note, 240)).filter(Boolean).slice(0, feedback ? 5 : 3) : []
  // Feedback is notes only; every other task must come back with new text.
  if (feedback ? notes.length === 0 : !text) throw new AiError(feedback ? 'The AI had no feedback to give.' : 'The AI returned an empty suggestion.', 502)
  return { text, notes }
}

/**
 * Request options that some models or providers refuse. A rejected option is dropped (or swapped for
 * its older name) and the request is repeated, and the choice is remembered for the next requests.
 */
type Options = { tokenParam: 'max_completion_tokens' | 'max_tokens'; temperature: boolean; jsonMode: boolean }
const options: Options = { tokenParam: 'max_completion_tokens', temperature: true, jsonMode: true }

type ProviderError = { message: string; code: string }

async function readProviderError(res: Response): Promise<ProviderError> {
  try {
    const body = (await res.json()) as { error?: { message?: unknown; code?: unknown; type?: unknown } }
    return {
      message: typeof body.error?.message === 'string' ? body.error.message : '',
      code: String(body.error?.code ?? body.error?.type ?? '')
    }
  } catch {
    return { message: '', code: '' }
  }
}

/** Turns a rejected option into a change to `options`. Returns false when the error is about something else. */
function adaptToRejection(message: string): boolean {
  const text = message.toLowerCase()
  if (text.includes('max_completion_tokens') && options.tokenParam === 'max_completion_tokens') {
    options.tokenParam = 'max_tokens'
    return true
  }
  if (text.includes('max_tokens') && options.tokenParam === 'max_tokens') {
    options.tokenParam = 'max_completion_tokens'
    return true
  }
  if (text.includes('temperature') && options.temperature) {
    options.temperature = false
    return true
  }
  if (text.includes('response_format') && options.jsonMode) {
    options.jsonMode = false
    return true
  }
  return false
}

/** Logged on the server so the person running it can see what the provider said. The key is never included. */
const logProviderError = (status: number, error: ProviderError) =>
  console.error(`[ai] provider returned ${status}${error.code ? ` (${error.code})` : ''}: ${error.message || 'no message'}`)

function failureFor(status: number, error: ProviderError): AiError {
  logProviderError(status, error)
  const code = error.code.toLowerCase()
  if (status === 401 || status === 403) return new AiError("The AI service rejected the server's API key.", 502)
  if (code === 'insufficient_quota' || status === 402) return new AiError('The AI account used by this server has run out of credit.', 502)
  if (status === 429) return new AiError('The AI service is busy right now. Please try again in a moment.', 429)
  if (code === 'model_not_found' || status === 404) return new AiError('The AI model configured on this server is not available.', 502)
  return new AiError('The AI service could not complete that request.', 502)
}

/**
 * Calls an OpenAI-compatible chat completions endpoint. The key and model come from the environment
 * and are never exposed to the browser. Set OPENAI_BASE_URL to use a proxy or compatible provider.
 */
export async function askModel(messages: ChatMessage[], { feedback = false } = {}): Promise<AiResponse> {
  const provider = providerConfig()
  if (!provider) throw new AiError('AI writing help is not set up on this server.', 503)
  const { apiKey, baseUrl, model } = provider
  const reasoning = /^(o\d|gpt-5)/i.test(model)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  try {
    // Each retry changes one rejected option, so a handful of attempts is the most it can take.
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages,
          [options.tokenParam]: reasoning ? MAX_OUTPUT_TOKENS_REASONING : MAX_OUTPUT_TOKENS,
          // Reasoning models only accept their default temperature.
          ...(options.temperature && !reasoning ? { temperature: 0.4 } : {}),
          ...(options.jsonMode ? { response_format: { type: 'json_object' } } : {})
        }),
        signal: controller.signal,
        cache: 'no-store'
      })

      if (!res.ok) {
        const error = await readProviderError(res)
        if (res.status === 400 && adaptToRejection(error.message)) continue
        throw failureFor(res.status, error)
      }

      const body = (await res.json()) as { choices?: Array<{ message?: { content?: string }; finish_reason?: string }> }
      const choice = body.choices?.[0]
      if (!choice?.message?.content && choice?.finish_reason === 'length') {
        throw new AiError('The AI ran out of room before it finished. Try again with less text.', 502)
      }
      return parseModelReply(choice?.message?.content ?? '', { feedback })
    }
    throw new AiError('The AI service could not complete that request.', 502)
  } catch (error) {
    if (error instanceof AiError) throw error
    if (error instanceof Error && error.name === 'AbortError') throw new AiError('The AI service took too long to answer.', 504)
    throw new AiError('The AI service could not be reached.', 502)
  } finally {
    clearTimeout(timer)
  }
}
