'use client'
import { useEffect, useRef, useState } from 'react'
import Alert from '@/components/ui/Alert'
import { SparklesIcon } from '@/components/ui/Icons'
import Menu from '@/components/ui/Menu'
import { requestAi, useAiAvailable, useAiConsent } from '@/hooks/useAi'
import { AI_LIMITS, AI_TASK_HINTS, AI_TASK_LABELS, hasPlaceholder, type AiContext, type AiResponse, type AiTask, type AiTextKind } from '@/lib/ai'

type Props = {
  /** The AI actions to offer, in order. */
  actions: AiTask[]
  /** The text currently in the field being helped. */
  original: string
  kind: AiTextKind
  context: AiContext
  /** Called with the text the user accepted (possibly edited by them first). */
  onApply: (text: string, task: AiTask) => void
  /** Label above the notes box for the 'from-notes' action. */
  notesLabel?: string
}

type Run = { task: AiTask; notes?: string }
type Result = AiResponse & { task: AiTask }

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length

/**
 * Real AI writing help, with the user in charge: nothing changes until they press Apply, they can
 * edit the suggestion first, bracketed placeholders are called out, a change can be undone, and the
 * first use asks for consent.
 */
export default function AiAssist({ actions, original, kind, context, onApply, notesLabel = 'Rough notes about this job' }: Props) {
  const available = useAiAvailable()
  const [consented, accept] = useAiConsent()

  const [pending, setPending] = useState<Run | null>(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState<AiTask | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)
  /** The text from before the last applied suggestion, so it can be restored. */
  const [undo, setUndo] = useState<string | null>(null)
  const mounted = useRef(true)
  /** Each request gets a number; an answer that is no longer the latest (cancelled or replaced) is dropped. */
  const latest = useRef(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  if (available === null) return null
  if (available === false) {
    return (
      <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
        AI writing help is off. Set OPENAI_BASE_URL (and a key, if the provider needs one) in .env.local and restart the server. See the README.
      </p>
    )
  }

  const jobDescriptionReady = (context.jobDescription?.trim().length ?? 0) >= 40
  const needsText = (task: AiTask) => ['improve', 'impact', 'grammar', 'shorten', 'feedback'].includes(task) && !original.trim()
  const busy = loading !== null
  const disabled = (task: AiTask) => busy || needsText(task) || (task === 'tailor-summary' && !jobDescriptionReady)
  const hint = (task: AiTask) =>
    needsText(task) ? 'Write something first' : task === 'tailor-summary' && !jobDescriptionReady ? 'Paste a job description first' : AI_TASK_HINTS[task]

  const run = async ({ task, notes: noteText }: Run) => {
    const id = ++latest.current
    setLoading(task)
    setError(null)
    setResult(null)
    setUndo(null)
    try {
      const reply = await requestAi({ task, kind, context, text: task === 'from-notes' ? noteText : original })
      if (!mounted.current || id !== latest.current) return
      setResult({ ...reply, task })
      setDraft(reply.text)
    } catch (err) {
      if (mounted.current && id === latest.current) setError(err instanceof Error ? err.message : 'The AI could not help with that.')
    } finally {
      if (mounted.current && id === latest.current) setLoading(null)
    }
  }

  const cancel = () => {
    latest.current++
    setLoading(null)
  }

  // The first request asks for consent; everything after runs straight away.
  const start = (next: Run) => {
    if (!consented) {
      setPending(next)
      return
    }
    void run(next)
  }

  const apply = () => {
    if (!result) return
    setUndo(original)
    onApply(draft.trim(), result.task)
    setResult(null)
    setNotesOpen(false)
    setNotes('')
  }

  const restore = () => {
    if (undo === null) return
    onApply(undo, 'grammar') // any task other than "from-notes" replaces the text
    setUndo(null)
  }

  const feedbackOnly = result?.task === 'feedback'

  return (
    <div className="space-y-3">
      {/* One menu instead of a row of buttons: the actions are there when wanted and out of the way otherwise. */}
      <Menu
        label={
          <span className="flex items-center gap-1.5" style={{ color: 'var(--accent-text)' }}>
            <SparklesIcon size={14} /> {busy ? 'Working…' : 'AI help'}
          </span>
        }
        disabled={busy}
        items={actions.map(task =>
          task === 'from-notes'
            ? { label: AI_TASK_LABELS[task], onSelect: () => setNotesOpen(open => !open), hint: hint(task) }
            : { label: AI_TASK_LABELS[task], onSelect: () => start({ task }), disabled: disabled(task), hint: hint(task) }
        )}
      />

      {notesOpen && (
        <div className="space-y-2 rounded-lg p-3" style={{ background: 'var(--bg-muted)' }}>
          <label htmlFor="ai-notes" className="field-label !mb-0">{notesLabel}</label>
          <textarea
            id="ai-notes"
            className="textarea"
            rows={3}
            maxLength={AI_LIMITS.text}
            value={notes}
            placeholder="Write it however it comes: what you did, what changed, who it helped. The AI only uses what you write here."
            onChange={event => setNotes(event.target.value)}
          />
          <button type="button" disabled={busy || !notes.trim()} onClick={() => start({ task: 'from-notes', notes })} className="btn btn-primary !py-1.5 text-xs">
            Turn into bullet points
          </button>
        </div>
      )}

      {pending && !consented && (
        <Alert tone="warn">
          <p className="mb-2">
            AI help sends the text you choose, plus the related details of your resume, to the AI service this app is connected to (<strong>an external AI provider</strong>, or a model on this computer) to write a suggestion. This app does not store it, and
            nothing changes until you review and apply a suggestion.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                accept()
                const next = pending
                setPending(null)
                void run(next)
              }}
              className="btn btn-primary !py-1.5 text-xs"
            >
              I understand, continue
            </button>
            <button type="button" onClick={() => setPending(null)} className="btn btn-outline !py-1.5 text-xs">
              Cancel
            </button>
          </div>
        </Alert>
      )}

      {loading && (
        <div className="surface space-y-2.5 p-4" role="status" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              <span className="spinner" /> {loading === 'feedback' ? 'Reading your text…' : 'Writing a suggestion…'}
            </p>
            <button type="button" onClick={cancel} className="btn btn-ghost !px-2 !py-1 text-xs">
              Cancel
            </button>
          </div>
          <div className="skeleton h-3 w-11/12" />
          <div className="skeleton h-3 w-9/12" />
          <div className="skeleton h-3 w-10/12" />
        </div>
      )}

      {error && (
        <Alert tone="danger">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="btn btn-ghost !px-2 !py-1 text-xs">
              Dismiss
            </button>
          </div>
        </Alert>
      )}

      {undo !== null && !result && !loading && (
        <p className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }} role="status">
          Suggestion applied.
          <button type="button" onClick={restore} className="font-semibold underline" style={{ color: 'var(--accent-text)' }}>
            Undo
          </button>
        </p>
      )}

      {result && feedbackOnly && (
        <div className="surface space-y-3 p-4" style={{ borderColor: 'var(--accent)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
            Feedback <span className="font-normal" style={{ color: 'var(--text-faint)' }}>· your text was not changed</span>
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm" style={{ color: 'var(--text)' }}>
            {result.notes.map(note => (
              <li key={note}>{note}</li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => start({ task: 'improve' })} disabled={busy} className="btn btn-primary !py-1.5 text-xs">
              Improve it for me
            </button>
            <button type="button" onClick={() => setResult(null)} className="btn btn-ghost !py-1.5 text-xs">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {result && !feedbackOnly && (
        <div className="surface space-y-3 p-4" style={{ borderColor: 'var(--accent)' }}>
          <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
            AI suggestion <span className="font-normal" style={{ color: 'var(--text-faint)' }}>· {AI_TASK_LABELS[result.task].toLowerCase()} · review it before using it</span>
          </p>

          <div className={original.trim() && result.task !== 'from-notes' ? 'grid gap-3 md:grid-cols-2' : ''}>
            {original.trim() && result.task !== 'from-notes' && (
              <div>
                <p className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>
                  <span>Before</span>
                  <span className="font-normal normal-case">{words(original)} words</span>
                </p>
                <p className="max-h-52 overflow-y-auto whitespace-pre-wrap rounded-lg p-3 text-sm" style={{ background: 'var(--bg-muted)', color: 'var(--text-muted)' }}>
                  {original}
                </p>
              </div>
            )}
            <div>
              <p className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--accent-text)' }}>
                <span>After (you can edit it)</span>
                <span className="font-normal normal-case" style={{ color: 'var(--text-faint)' }}>{words(draft)} words</span>
              </p>
              <textarea
                className="textarea"
                rows={Math.min(10, Math.max(3, draft.split('\n').length + 1))}
                value={draft}
                onChange={event => setDraft(event.target.value)}
                aria-label="Suggested text (you can edit it)"
              />
            </div>
          </div>

          {hasPlaceholder(draft) && (
            <Alert tone="warn">
              Replace the bracketed placeholders, like [number], with your real figures before you use this. The AI does not know them and will not guess.
            </Alert>
          )}

          {result.notes.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              {result.notes.map(note => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={apply} disabled={!draft.trim()} className="btn btn-primary !py-1.5 text-xs">
              {result.task === 'from-notes' && original.trim() ? 'Add to my bullets' : 'Use this text'}
            </button>
            <button type="button" onClick={() => start({ task: result.task, notes })} disabled={busy} className="btn btn-outline !py-1.5 text-xs">
              Try again
            </button>
            <button type="button" onClick={() => setResult(null)} className="btn btn-ghost !py-1.5 text-xs">
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
