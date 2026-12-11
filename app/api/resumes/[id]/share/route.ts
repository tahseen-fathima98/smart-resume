import { NextResponse } from 'next/server'
import { ensureShareId, isValidResumeId } from '@/lib/server/resumeStore'
import { getOrCreateSessionId } from '@/lib/server/session'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const shareId = isValidResumeId(id) ? await ensureShareId(await getOrCreateSessionId(), id) : null
    if (!shareId) return NextResponse.json({ error: 'Save your resume before sharing it.' }, { status: 404 })
    return NextResponse.json({ shareId })
  } catch (error) {
    console.error('Failed to create share link', error)
    return NextResponse.json({ error: 'Could not create a share link. Please try again.' }, { status: 500 })
  }
}
