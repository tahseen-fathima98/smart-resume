'use client'
import { useEffect, useRef, useState } from 'react'
import { CheckIcon, FileIcon, PlusIcon } from '@/components/ui/Icons'
import { getTemplate } from '@/lib/templates'
import type { ResumeSummary } from '@/lib/types'

type Props = {
  resumes: ResumeSummary[]
  activeId: string
  onOpen: (id: string) => void
  onCreate: () => void
  onDuplicate: () => void
  onClear: () => void
  onDelete: () => void
}

function timeAgo(iso: string): string {
  const seconds = Math.max(0, (Date.now() - Date.parse(iso)) / 1000)
  if (!Number.isFinite(seconds)) return ''
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

const label = (resume: ResumeSummary) => resume.name.trim() || 'Untitled resume'

/** "My resumes": switch between resumes, start a new one, duplicate, clear or delete the open one. */
export default function ResumeSwitcher({ resumes, activeId, onOpen, onCreate, onDuplicate, onClear, onDelete }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const active = resumes.find(item => item.id === activeId)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const act = (run: () => void) => () => {
    setOpen(false)
    run()
  }
  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--bg-muted)]'

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(value => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn btn-ghost max-w-[14rem] !gap-2 !px-3 !py-1.5 text-sm"
      >
        <FileIcon size={15} />
        <span className="truncate">{active ? label(active) : 'My resumes'}</span>
        <span aria-hidden="true" className="text-[10px] opacity-60">▾</span>
      </button>

      {open && (
        <div role="menu" className="surface absolute left-0 top-full z-40 mt-2 w-72 p-2" style={{ boxShadow: 'var(--shadow-lg)' }}>
          <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>My resumes</p>
          <ul className="max-h-64 overflow-y-auto">
            {resumes.map(resume => (
              <li key={resume.id}>
                <button type="button" role="menuitem" onClick={act(() => onOpen(resume.id))} className={item} style={resume.id === activeId ? { background: 'var(--accent-soft)' } : undefined}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium" style={{ color: 'var(--text)' }}>{label(resume)}</span>
                    <span className="block truncate text-xs" style={{ color: 'var(--text-faint)' }}>
                      {[resume.title, getTemplate(resume.template).title, timeAgo(resume.updatedAt)].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {resume.id === activeId && <CheckIcon size={15} />}
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-1 border-t pt-1" style={{ borderColor: 'var(--border)' }}>
            <button type="button" role="menuitem" onClick={act(onCreate)} className={item} style={{ color: 'var(--accent-text)' }}>
              <PlusIcon size={15} /> New resume
            </button>
            <button type="button" role="menuitem" onClick={act(onDuplicate)} className={item} style={{ color: 'var(--text)' }}>
              Duplicate this resume
            </button>
            <button type="button" role="menuitem" onClick={act(onClear)} className={item} style={{ color: 'var(--text)' }}>
              Clear this resume
            </button>
            <button type="button" role="menuitem" onClick={act(onDelete)} className={item} style={{ color: 'var(--danger)' }}>
              Delete this resume
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
