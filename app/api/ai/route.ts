import { NextResponse } from 'next/server'
import { AI_LIMITS, AI_TASKS, type AiContext, type AiRequest, type AiTask, type AiTextKind } from '@/lib/ai'
import { AiError, askModel, isAiConfigured } from '@/lib/server/ai/openai'
import { buildMessages } from '@/lib/server/ai/prompts'
import { checkRateLimit } from '@/lib/server/ai/rateLimit'
import { clientKey, hitAll } from '@/lib/server/limit'
import { getOrCreateSessionId } from '@/lib/server/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BODY_BYTES = 40 * 1024
const fail = (error: string, status: number, headers?: HeadersInit) => NextResponse.json({ error }, { status, headers })

const str = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : undefined)

/** Keeps only the fields the prompts use, trimmed to size, so nothing else reaches the model. */
function sanitizeContext(value: unknown): AiContext {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    title: str(raw.title, 120),
    role: str(raw.role, 120),
    company: str(raw.company, 120),
    summary: str(raw.summary, 800),
    jobDescription: str(raw.jobDescription, AI_LIMITS.jobDescription),
    skills: Array.isArray(raw.skills) ? raw.skills.filter((s): s is string => typeof s === 'string').slice(0, AI_LIMITS.skills).map(s => s.slice(0, 40)) : undefined,
    experiences: Array.isArray(raw.experiences)
      ? raw.experiences.slice(0, AI_LIMITS.experiences).map(item => {
          const e = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
          return { role: str(e.role, 100) ?? '', company: str(e.company, 100) ?? '', date: str(e.date, 40) ?? '', details: str(e.details, AI_LIMITS.experienceDetails) ?? '' }
        })
      : undefined
  }
}

/** Whether AI writing help is switched on for this server. The browser uses it to show or hide the feature. */
export async function GET() {
  return NextResponse.json({ available: isAiConfigured() }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!isAiConfigured()) return fail('AI writing help is not set up on this server.', 503)

  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) return fail('That is too much text for one request.', 413)

  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
  } catch {
    return fail('The request was not valid JSON.', 400)
  }

  const task = AI_TASKS.find(t => t === body.task) as AiTask | undefined
  if (!task) return fail('Unknown AI task.', 400)

  const text = str(body.text, AI_LIMITS.text)?.trim()
  const context = sanitizeContext(body.context)
  const kind: AiTextKind = body.kind === 'paragraph' ? 'paragraph' : 'achievements'

  // Each task needs its own input; asking early avoids paying for a pointless request.
  if (['improve', 'impact', 'grammar', 'shorten', 'from-notes', 'feedback'].includes(task) && !text) return fail('Add some text first.', 400)
  if (task === 'tailor-summary' && (context.jobDescription?.trim().length ?? 0) < 40) return fail('Paste a longer job description first.', 400)
  if (task === 'summary' && !context.title && !context.experiences?.length && !context.skills?.length) return fail('Add your title, a job or some skills first.', 400)

  const windowMs = AI_LIMITS.windowMinutes * 60_000
  // Per address and globally as well, so clearing cookies cannot be used to run up the AI bill.
  const wait = Math.max(
    checkRateLimit(await getOrCreateSessionId()),
    hitAll([
      [`ai:ip:${clientKey(request)}`, AI_LIMITS.perWindow * 2, windowMs],
      ['ai:global', 300, windowMs]
    ])
  )
  if (wait > 0) return fail(`You have used a lot of AI requests. Please try again in ${Math.ceil(wait / 60)} min.`, 429, { 'Retry-After': String(wait) })

  const aiRequest: AiRequest = { task, text, kind, context }
  try {
    const reply = await askModel(buildMessages(aiRequest), { feedback: task === 'feedback' })
    // Feedback never changes the text: it comes back exactly as it was sent.
    return NextResponse.json(task === 'feedback' ? { ...reply, text } : reply, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof AiError) {
      console.error('AI request failed:', error.message)
      return fail(error.message, error.status)
    }
    console.error('AI request failed unexpectedly')
    return fail('Something went wrong with the AI service.', 500)
  }
}
