import { NextResponse } from 'next/server'
import { normalizeResume } from '@/lib/resumeData'
import { resumeToDocx } from '@/lib/server/exportDocx'
import { clientKey, hit } from '@/lib/server/limit'

export const runtime = 'nodejs'

const MAX_BODY_BYTES = 256 * 1024
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/** Builds a Word version of the resume that is posted to it. Nothing is stored. */
export async function POST(request: Request) {
  const wait = hit(`export:ip:${clientKey(request)}`, 30, 10 * 60_000)
  if (wait > 0) return NextResponse.json({ error: 'Too many exports. Please try again in a few minutes.' }, { status: 429, headers: { 'Retry-After': String(wait) } })
  try {
    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: 'Resume is too large to export.' }, { status: 413 })

    const resume = normalizeResume((JSON.parse(raw) as { data?: unknown }).data)
    const file = await resumeToDocx(resume)
    const fileName = `${(resume.name || 'Resume').replace(/[^\w .-]/g, '').trim() || 'Resume'} - Resume.docx`

    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': DOCX_TYPE,
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store'
      }
    })
  } catch (error) {
    console.error('Failed to export resume', error)
    return NextResponse.json({ error: 'Could not create the Word file. Please try again.' }, { status: 500 })
  }
}
