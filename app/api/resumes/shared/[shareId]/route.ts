import { NextResponse } from 'next/server'
import { getResumeByShareId } from '@/lib/server/resumeStore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params
  const record = await getResumeByShareId(shareId)

  if (!record) {
    return NextResponse.json({ error: 'This shared resume could not be found.' }, { status: 404 })
  }

  // Only the resume content is public; ids and timestamps stay private.
  return NextResponse.json({ resume: record.data })
}
