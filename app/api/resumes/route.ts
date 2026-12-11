import { NextResponse } from 'next/server'
import { clientKey, hit } from '@/lib/server/limit'
import { createResume, listResumes } from '@/lib/server/resumeStore'
import { getOrCreateSessionId } from '@/lib/server/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BODY_BYTES = 256 * 1024
const MAX_RESUMES = 25

/** The resumes this browser owns, newest first. */
export async function GET() {
  const sessionId = await getOrCreateSessionId()
  return NextResponse.json({ resumes: await listResumes(sessionId) }, { headers: { 'Cache-Control': 'no-store' } })
}

/** Creates a resume, optionally starting from the posted data (used to duplicate one). */
export async function POST(request: Request) {
  const wait = hit(`create:ip:${clientKey(request)}`, 40, 60 * 60_000)
  if (wait > 0) return NextResponse.json({ error: 'Too many new resumes. Please try again later.' }, { status: 429, headers: { 'Retry-After': String(wait) } })
  try {
    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: 'Resume is too large.' }, { status: 413 })

    const body = raw ? (JSON.parse(raw) as { data?: unknown }) : {}
    const sessionId = await getOrCreateSessionId()
    if ((await listResumes(sessionId)).length >= MAX_RESUMES) {
      return NextResponse.json({ error: `You can keep up to ${MAX_RESUMES} resumes. Delete one to make room.` }, { status: 409 })
    }

    const resume = await createResume(sessionId, body.data ?? {})
    return NextResponse.json({ resume }, { status: 201 })
  } catch (error) {
    console.error('Failed to create resume', error)
    return NextResponse.json({ error: 'Could not create a resume. Please try again.' }, { status: 500 })
  }
}
