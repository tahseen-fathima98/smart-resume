'use client'
import { useState } from 'react'
import ResumeViewer from '@/components/resume/ResumeViewer'
import Alert from '@/components/ui/Alert'
import { DownloadIcon, LinkIcon } from '@/components/ui/Icons'
import Menu from '@/components/ui/Menu'
import { downloadBlob } from '@/lib/download'
import { resumeToMarkdown, resumeToPlainText } from '@/lib/exportText'
import PrintRoot, { printResume } from '@/components/resume/PrintRoot'
import type { ResumeData } from '@/lib/types'

type Props = {
  resumeId: string
  resume: ResumeData
  /** Flushes pending edits to the server and resolves true when they are stored. */
  saveNow: () => Promise<boolean>
}

export default function ReviewStep({ resumeId, resume, saveNow }: Props) {
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [shareError, setShareError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const baseName = `${resume.name || 'Resume'} - Resume`

  const downloadWord = async () => {
    setExporting(true)
    setExportError(null)
    try {
      const res = await fetch('/api/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: resume }) })
      if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error || 'Could not create the Word file.')
      downloadBlob(await res.blob(), `${baseName}.docx`)
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Could not create the Word file.')
    } finally {
      setExporting(false)
    }
  }

  const downloadText = () => downloadBlob(new Blob([resumeToPlainText(resume)], { type: 'text/plain;charset=utf-8' }), `${baseName}.txt`)

  const downloadMarkdown = () => downloadBlob(new Blob([resumeToMarkdown(resume)], { type: 'text/markdown;charset=utf-8' }), `${baseName}.md`)

  /** Everything about the resume as JSON: a backup that can be imported again from the first step. */
  const downloadBackup = () => downloadBlob(new Blob([JSON.stringify(resume, null, 2)], { type: 'application/json' }), `${baseName}.json`)

  const share = async () => {
    setSharing(true)
    setShareError(null)
    try {
      // Make sure the shared page shows exactly what is on screen.
      if (!(await saveNow())) throw new Error('Your latest changes could not be saved. Check your connection and try again.')

      const res = await fetch(`/api/resumes/${resumeId}/share`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create a share link.')
      setShareUrl(`${window.location.origin}/shared/${data.shareId}`)
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSharing(false)
    }
  }

  const copy = async () => {
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard access can be blocked; the link stays selectable in the field.
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-center gap-3">
        <button onClick={() => printResume(baseName)} className="btn btn-primary">
          <DownloadIcon /> Download PDF
        </button>
        <button onClick={share} disabled={sharing} className="btn btn-outline">
          {sharing ? <span className="spinner" /> : <LinkIcon />} Share link
        </button>
        <Menu
          label={exporting ? 'Preparing…' : 'More formats'}
          disabled={exporting}
          items={[
            { label: 'Word (.docx)', onSelect: () => void downloadWord(), hint: 'A clean, editable single-column version' },
            { label: 'Plain text (.txt)', onSelect: downloadText, hint: 'For application forms that ask you to paste your resume' },
            { label: 'Markdown (.md)', onSelect: downloadMarkdown, hint: 'For GitHub, Notion and personal sites' },
            'divider',
            { label: 'Backup (.json)', onSelect: downloadBackup, hint: 'A full copy you can import again from the first step' }
          ]}
        />
      </div>
      <p className="no-print text-center text-xs" style={{ color: 'var(--text-faint)' }}>
        The PDF keeps your design exactly. Other formats are under More formats.
      </p>
      {exportError && <Alert tone="danger" className="mx-auto max-w-lg">{exportError}</Alert>}

      {shareError && <Alert tone="danger" className="mx-auto max-w-lg">{shareError}</Alert>}

      {shareUrl && (
        <Alert tone="success" className="mx-auto max-w-lg">
          <p className="mb-2">Anyone with this link can view your resume. It always shows your latest saved version.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input readOnly value={shareUrl} className="input flex-1" aria-label="Share link" onFocus={e => e.target.select()} />
            <button onClick={copy} className="btn btn-primary whitespace-nowrap">{copied ? 'Copied' : 'Copy link'}</button>
          </div>
        </Alert>
      )}

      <div className="surface-muted p-4 sm:p-8">
        <ResumeViewer resume={resume} showPages />
      </div>

      <PrintRoot resume={resume} />
    </div>
  )
}
