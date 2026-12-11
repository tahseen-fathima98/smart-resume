import { NextResponse } from 'next/server'
import { deleteResume, getResume, isValidResumeId, saveResume } from '@/lib/server/resumeStore'
import { getOrCreateSessionId } from '@/lib/server/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BODY_BYTES = 256 * 1024
type Context = { params: Promise<{ id: string }> }

const notFound = () => NextResponse.json({ error: 'Resume not found.' }, { status: 404 })

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params
  if (!isValidResumeId(id)) return notFound()

  const resume = await getResume(await getOrCreateSessionId(), id)
  return resume ? NextResponse.json({ resume }, { headers: { 'Cache-Control': 'no-store' } }) : notFound()
}

/** Saves a resume, creating it if the browser made up a new id for it. */
export async function PUT(request: Request, { params }: Context) {
  try {
    const { id } = await params
    if (!isValidResumeId(id)) return notFound()

    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: 'Resume is too large to save.' }, { status: 413 })

    const body = JSON.parse(raw) as { data?: unknown }
    if (!body.data || typeof body.data !== 'object') return NextResponse.json({ error: 'Missing resume data.' }, { status: 400 })

    const resume = await saveResume(await getOrCreateSessionId(), id, body.data)
    return resume ? NextResponse.json({ resume }) : notFound()
  } catch (error) {
    console.error('Failed to save resume', error)
    return NextResponse.json({ error: 'Could not save your resume. Please try again.' }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { id } = await params
    if (!isValidResumeId(id)) return notFound()
    return (await deleteResume(await getOrCreateSessionId(), id)) ? NextResponse.json({ ok: true }) : notFound()
  } catch (error) {
    console.error('Failed to delete resume', error)
    return NextResponse.json({ error: 'Could not delete your resume. Please try again.' }, { status: 500 })
  }
}
