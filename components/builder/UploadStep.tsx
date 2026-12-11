'use client'
import { useState } from 'react'
import Alert from '@/components/ui/Alert'
import { CheckIcon, UploadIcon } from '@/components/ui/Icons'
import { isImageFile, recognizeFile } from '@/lib/client/ocr'
import { isResumeEmpty, normalizeResume } from '@/lib/resumeData'
import type { ParsedResume, ResumeData } from '@/lib/types'

type Props = {
  /** The resume currently being edited. Importing replaces it, so we warn when it has content. */
  current: ResumeData
  /** Called the moment a file has been read. The imported content replaces the resume immediately. */
  onImport: (parsed: ParsedResume) => void
  /** Moves on to the next step. */
  onContinue: () => void
}

type ImportResult = { parsed: ParsedResume; warnings: string[]; fileName: string }

const ACCEPTED_TYPES = '.pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,.json'

/** Reads a backup made with "Backup (JSON)" on the last step. Only the content is brought in; your current design is kept. */
function readBackup(text: string): ParsedResume {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('That JSON file could not be read. Use a backup made with "Backup (JSON)".')
  }
  if (!raw || typeof raw !== 'object' || !('experiences' in raw || 'name' in raw)) throw new Error('That JSON file is not a resume backup.')
  const { template: _template, design: _design, photo: _photo, custom: _custom, canvas: _canvas, ...content } = normalizeResume(raw)
  return content
}

export default function UploadStep({ current, onImport, onContinue }: Props) {
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  /** Shown while a picture is being read with OCR, which takes longer than a text file. */
  const [ocrStatus, setOcrStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)

  // Choosing a file reads it straight away, so the fields fill in without a second click.
  const pickFile = (picked: File | undefined) => {
    if (!picked || loading) return
    setError(null)
    setResult(null)
    setFile(picked)
    void readFile(picked)
  }

  const handleDrag = (event: React.DragEvent) => {
    event.preventDefault()
    setDragActive(event.type !== 'dragleave')
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    setDragActive(false)
    pickFile(event.dataTransfer.files[0])
  }

  /** Sends the file (or the text read from a picture) to the importer. */
  const importFrom = async (body: FormData | string) => {
    const res = await fetch('/api/upload', body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
    const data = await res.json()
    return { ok: res.ok, data }
  }

  const readPicture = async (picked: File) => {
    setOcrStatus('Reading the picture of your resume. The first time this downloads the text reader, so it can take a minute…')
    const text = await recognizeFile(picked, ({ page, pages, percent }) =>
      setOcrStatus(`Reading page ${page} of ${pages}… ${percent}%`)
    )
    return importFrom(JSON.stringify({ text }))
  }

  const readFile = async (file: File) => {
    setLoading(true)
    setError(null)
    try {
      let outcome
      if (/\.json$/i.test(file.name)) {
        outcome = { ok: true, data: { parsed: readBackup(await file.text()), warnings: [] as string[] } }
      } else if (isImageFile(file)) {
        outcome = await readPicture(file)
      } else {
        const formData = new FormData()
        formData.append('file', file)
        outcome = await importFrom(formData)
        // A PDF with no text layer is a scan: read it as a picture instead.
        if (!outcome.ok && outcome.data.code === 'no-text' && !isImageFile(file)) outcome = await readPicture(file)
      }
      if (!outcome.ok) throw new Error(outcome.data.error || 'We could not read that file.')
      // Applied right away, so no later click (including the footer's Continue) can skip the import.
      onImport(outcome.data.parsed)
      setResult({ parsed: outcome.data.parsed, warnings: outcome.data.warnings ?? [], fileName: file.name })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while reading your file.')
    } finally {
      setLoading(false)
      setOcrStatus(null)
    }
  }

  if (result) {
    return (
      <ImportReview
        result={result}
        onContinue={onContinue}
        onBack={() => {
          setResult(null)
          setFile(null)
        }}
      />
    )
  }

  const borderColor = dragActive ? 'var(--accent)' : file ? 'var(--success)' : 'var(--border-strong)'

  return (
    <div className="mx-auto max-w-xl">
      {!isResumeEmpty(current) && (
        <Alert tone="warn" className="mb-5">
          You already have a resume in progress. Importing a file will replace it. Skip this step to keep editing it.
        </Alert>
      )}

      <div
        className="relative rounded-xl px-6 py-12 text-center transition-colors"
        style={{ border: `1.5px dashed ${borderColor}`, background: dragActive ? 'var(--accent-soft)' : 'var(--bg-muted)' }}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        <input
          id="resume-file"
          type="file"
          accept={ACCEPTED_TYPES}
          onChange={event => pickFile(event.target.files?.[0])}
          disabled={loading}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          aria-label="Choose a resume file"
        />

        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
          style={
            file
              ? { background: 'var(--success-soft)', color: 'var(--success)' }
              : { background: 'var(--bg-raised)', color: 'var(--text-faint)', border: '1px solid var(--border)' }
          }
        >
          {file ? <CheckIcon size={22} /> : <UploadIcon size={22} />}
        </div>

        {file ? (
          <>
            <p className="break-all font-medium" style={{ color: 'var(--text)' }}>{file.name}</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </>
        ) : (
          <>
            <p className="font-medium" style={{ color: 'var(--text)' }}>Drag and drop your resume</p>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>or click to browse</p>
            <p className="mt-2 text-xs" style={{ color: 'var(--text-faint)' }}>PDF, DOCX, TXT, a picture (PNG, JPG) or a JSON backup, up to 10 MB</p>
          </>
        )}
      </div>

      {ocrStatus && <p className="mt-4 text-sm" style={{ color: 'var(--text-muted)' }} role="status">{ocrStatus}</p>}
      {error && <Alert tone="danger" className="mt-4">{error}</Alert>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {file ? (
          <button onClick={() => void readFile(file)} disabled={loading} className="btn btn-primary flex-1">
            {loading && <span className="spinner" />}
            {loading ? (ocrStatus ? 'Reading the picture…' : 'Reading your resume…') : 'Try reading it again'}
          </button>
        ) : (
          <label htmlFor="resume-file" className="btn btn-primary flex-1 cursor-pointer">Choose a file</label>
        )}
        <button onClick={onContinue} disabled={loading} className="btn btn-outline flex-1">
          {isResumeEmpty(current) ? 'Start from scratch' : 'Keep my current resume'}
        </button>
      </div>

      <p className="mt-6 text-xs leading-relaxed" style={{ color: 'var(--text-faint)' }}>
        We read the text in your file (scanned PDFs and pictures are read with OCR) and sort it into contact details, summary, experience, education, skills, projects,
        certifications and languages. You will see what we found before anything is used, and you can edit everything afterwards.
      </p>
    </div>
  )
}

function ImportReview({ result, onContinue, onBack }: { result: ImportResult; onContinue: () => void; onBack: () => void }) {
  const { parsed, warnings, fileName } = result
  const { contact } = parsed
  const contactFound = [contact.email, contact.phone, contact.location, contact.linkedin, contact.website].filter(Boolean).length

  const rows: Array<{ label: string; value: string; found: boolean }> = [
    { label: 'Name', value: parsed.name || 'Not found', found: Boolean(parsed.name) },
    { label: 'Title', value: parsed.title || 'Not found', found: Boolean(parsed.title) },
    { label: 'Contact details', value: contactFound ? `${contactFound} found` : 'Not found', found: contactFound > 0 },
    { label: 'Summary', value: parsed.summary ? `${parsed.summary.length} characters` : 'Not found', found: Boolean(parsed.summary) },
    { label: 'Work experience', value: count(parsed.experiences.length, 'role'), found: parsed.experiences.length > 0 },
    { label: 'Education', value: count(parsed.education.length, 'entry', 'entries'), found: parsed.education.length > 0 },
    { label: 'Skills', value: count(parsed.skills.length, 'skill'), found: parsed.skills.length > 0 },
    { label: 'Projects', value: count(parsed.projects.length, 'project'), found: parsed.projects.length > 0 },
    { label: 'Certifications', value: count(parsed.certifications.length, 'certification'), found: parsed.certifications.length > 0 },
    { label: 'Languages', value: count(parsed.languages.length, 'language'), found: parsed.languages.length > 0 },
    { label: 'Other sections', value: parsed.extraSections.map(section => section.title).join(', ') || 'Not found', found: parsed.extraSections.length > 0 }
  ]

  return (
    <div className="mx-auto max-w-xl">
      <h3 className="flex items-center gap-2 text-lg font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
        <span className="flex h-6 w-6 items-center justify-center rounded-full" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
          <CheckIcon size={14} strokeWidth={3} />
        </span>
        Resume imported
      </h3>
      <p className="mb-5 mt-1 break-all text-sm" style={{ color: 'var(--text-muted)' }}>Here is what we found in {fileName}</p>

      <ul className="surface divide-y" style={{ borderColor: 'var(--border)' }}>
        {rows.map(row => (
          <li key={row.label} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm" style={{ borderColor: 'var(--border)' }}>
            <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
            <span className="truncate font-medium" style={{ color: row.found ? 'var(--text)' : 'var(--text-faint)' }}>{row.value}</span>
          </li>
        ))}
      </ul>

      {warnings.map(warning => (
        <Alert key={warning} tone="warn" className="mt-3">{warning}</Alert>
      ))}

      <p className="mt-4 text-xs" style={{ color: 'var(--text-faint)' }}>
        Anything we missed can be added in the next steps. Your template and design choices were kept.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button onClick={onContinue} className="btn btn-primary flex-1">Continue</button>
        <button onClick={onBack} className="btn btn-outline flex-1">Import a different file</button>
      </div>
    </div>
  )
}

const count = (n: number, singular: string, plural = `${singular}s`) => (n === 0 ? 'Not found' : `${n} ${n === 1 ? singular : plural}`)
