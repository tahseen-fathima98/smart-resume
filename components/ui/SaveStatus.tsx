import type { SaveStatus as Status } from '@/hooks/useResumeDraft'
import { CheckIcon } from './Icons'

/** The full label from tablet width up, and a short one on phones so the header never wraps. */
const COPY: Record<Exclude<Status, 'idle'>, { label: string; short: string; className: string }> = {
  saving: { label: 'Saving…', short: 'Saving…', className: 'badge' },
  saved: { label: 'All changes saved', short: 'Saved', className: 'badge badge-success' },
  'local-only': { label: 'Saved on this device only', short: 'On this device', className: 'badge badge-warn' }
}

export default function SaveStatus({ status }: { status: Status }) {
  if (status === 'idle') return null
  const { label, short, className } = COPY[status]
  return (
    <span className={`${className} whitespace-nowrap`} role="status" aria-live="polite" title={label}>
      {status === 'saving' && <span className="spinner" style={{ width: '0.7rem', height: '0.7rem', borderWidth: 2 }} />}
      {status === 'saved' && <CheckIcon size={12} />}
      <span className="hidden sm:inline">{label}</span>
      <span className="sm:hidden">{short}</span>
    </span>
  )
}
