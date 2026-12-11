import { NextResponse } from 'next/server'
import { clientKey, hitAll } from '@/lib/server/limit'
import { extractTextFromFile, parseResumeText } from '@/lib/server/resumeParser'

export const runtime = 'nodejs'

const MAX_FILE_BYTES = 10 * 1024 * 1024
/** Text read from a picture in the browser is far smaller than any real file. */
const MAX_TEXT_CHARS = 60_000
const ALLOWED_EXTENSIONS = ['pdf', 'docx', 'txt']
const MIN_TEXT_CHARS = 30

const fail = (error: string, status: number, code?: string) => NextResponse.json({ error, code }, { status })

/**
 * Reads a resume. Two kinds of request are accepted: a file (multipart form), or JSON with `text`
 * that the browser already read from a scanned PDF or an image, which then goes through the same parser.
 */
export async function POST(request: Request) {
  const wait = hitAll([
    [`upload:ip:${clientKey(request)}`, 20, 10 * 60_000],
    ['upload:global', 200, 10 * 60_000]
  ])
  if (wait > 0) return NextResponse.json({ error: 'Too many uploads. Please try again in a few minutes.' }, { status: 429, headers: { 'Retry-After': String(wait) } })

  try {
    if (request.headers.get('content-type')?.includes('application/json')) {
      const body = (await request.json().catch(() => null)) as { text?: unknown } | null
      const text = typeof body?.text === 'string' ? body.text.slice(0, MAX_TEXT_CHARS) : ''
      if (text.trim().length < MIN_TEXT_CHARS) return fail('We could not find readable text in that picture. A sharper or larger scan helps.', 422, 'no-text')
      return NextResponse.json(parseResumeText(text))
    }

    const file = (await request.formData()).get('file')

    if (!(file instanceof File)) return fail('No file provided.', 400)
    if (file.size > MAX_FILE_BYTES) return fail('That file is larger than the 10 MB limit.', 400)

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'doc') return fail('Legacy .doc files are not supported. Save it as .docx or PDF and try again.', 400)
    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) return fail('Please upload a PDF, DOCX, TXT or an image (PNG, JPG) of your resume.', 400)

    const buffer = Buffer.from(await file.arrayBuffer())
    const text = await extractTextFromFile(buffer, file.type, file.name)

    // A PDF with no text layer is a picture of a page; the browser can read it with OCR.
    if (text.trim().length < MIN_TEXT_CHARS) {
      return fail('This file has no selectable text, so it is probably a scan or a picture of a page.', 422, 'no-text')
    }

    return NextResponse.json(parseResumeText(text))
  } catch (error) {
    console.error('Failed to process upload', error)
    return fail('Something went wrong while reading that file.', 500)
  }
}
