'use client'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import ResumeViewer from '@/components/resume/ResumeViewer'
import Alert from '@/components/ui/Alert'
import { DownloadIcon } from '@/components/ui/Icons'
import PrintRoot, { printResume } from '@/components/resume/PrintRoot'
import { normalizeResume } from '@/lib/resumeData'
import type { ResumeData } from '@/lib/types'

export default function SharedResumePage() {
  const { shareId } = useParams<{ shareId: string }>()
  const [resume, setResume] = useState<ResumeData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const res = await fetch(`/api/resumes/shared/${shareId}`, { cache: 'no-store' })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'This shared resume could not be found.')
        if (!cancelled) setResume(normalizeResume(data.resume))
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load this resume.')
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [shareId])

  return (
    <div className="min-h-screen px-3 py-10 sm:px-4 sm:py-14" style={{ background: 'var(--bg)' }}>
      <div className="mx-auto max-w-3xl">
        <div className="no-print mb-6 flex items-center justify-between">
          <h1 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
            {resume?.name ? `${resume.name}'s resume` : 'Shared resume'}
          </h1>
          {resume && (
            <button onClick={() => printResume(`${resume?.name || 'Resume'} - Resume`)} className="btn btn-outline">
              <DownloadIcon /> Download PDF
            </button>
          )}
        </div>

        {!resume && !error && (
          <div className="flex justify-center py-20">
            <span className="spinner" style={{ width: '2rem', height: '2rem', borderWidth: 3 }} aria-label="Loading resume" />
          </div>
        )}
        {error && <Alert tone="danger" className="text-center">{error}</Alert>}
        {resume && (
          <>
            <ResumeViewer resume={resume} />
            <PrintRoot resume={resume} />
          </>
        )}
      </div>
    </div>
  )
}
