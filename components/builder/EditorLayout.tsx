'use client'
import ResumeViewer from '@/components/resume/ResumeViewer'
import { isResumeEmpty, SAMPLE_RESUME } from '@/lib/resumeData'
import type { ResumeData } from '@/lib/types'

type Props = {
  resume: ResumeData
  children: React.ReactNode
}

/** An editor on the left with a live preview that stays in view on the right. */
export default function EditorLayout({ resume, children }: Props) {
  const empty = isResumeEmpty(resume)
  const shown = empty ? { ...SAMPLE_RESUME, template: resume.template, design: resume.design, custom: resume.custom } : resume

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="min-w-0">{children}</div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="surface p-4" style={{ boxShadow: 'var(--shadow-sm)' }}>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Live preview</h3>
            <span className="text-xs" style={{ color: 'var(--text-faint)' }}>{empty ? 'Sample content' : 'Your content'}</span>
          </div>
          <div className="overflow-hidden rounded-md" style={{ boxShadow: 'var(--shadow-md)' }}>
            <ResumeViewer resume={shown} showPages />
          </div>
        </div>
      </div>
    </div>
  )
}
