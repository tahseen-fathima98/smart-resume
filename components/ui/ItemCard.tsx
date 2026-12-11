import { CloseIcon, PlusIcon } from './Icons'

export function SectionHeader({ title, onAdd, addLabel }: { title: string; onAdd: () => void; addLabel: string }) {
  return (
    <div className="flex items-center justify-between">
      <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{title}</h3>
      <button onClick={onAdd} className="btn btn-ghost !px-2.5 !py-1 text-xs" aria-label={addLabel}>
        <PlusIcon size={14} /> Add
      </button>
    </div>
  )
}

/** A removable card for one repeated entry (a job, a degree, a project...). */
export function ItemCard({ label, onRemove, children }: { label: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className="surface relative space-y-3 p-4">
      <button
        onClick={onRemove}
        className="absolute right-3 top-3 rounded p-1"
        style={{ color: 'var(--text-faint)' }}
        aria-label={`Remove ${label}`}
      >
        <CloseIcon size={15} />
      </button>
      {children}
    </div>
  )
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <p className="text-sm" style={{ color: 'var(--text-faint)' }}>{children}</p>
}
