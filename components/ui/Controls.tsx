'use client'
import { useId } from 'react'

/**
 * Mutually exclusive choices. Two or three options are shown side by side (one click, all visible); more than that
 * becomes a dropdown, so long rows of buttons never crowd the panel.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string
  options: Array<{ id: T; label: string }>
  value: T
  onChange: (value: T) => void
}) {
  if (options.length > 3) return <SelectField label={label} options={options} value={value} onChange={onChange} />
  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="inline-flex flex-wrap gap-1 rounded-lg p-1" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border)' }} role="group" aria-label={label}>
        {options.map(option => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={value === option.id}
            className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
            style={value === option.id ? { background: 'var(--bg-raised)', color: 'var(--accent-text)', boxShadow: 'var(--shadow-sm)' } : { color: 'var(--text-muted)' }}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** A slider with its current value shown beside the label. */
export function RangeField({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  onChange
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="field-label !mb-0">{label}</label>
        <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {Number.isInteger(value) ? value : value.toFixed(2).replace(/0$/, '')}
          {unit}
        </span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} className="slider w-full" />
    </div>
  )
}

/** A compact number input with a unit, for exact positions and sizes. */
export function NumberField({ label, value, unit = 'mm', step = 0.5, min, max, disabled, onChange }: { label: string; value: number; unit?: string; step?: number; min?: number; max?: number; disabled?: boolean; onChange: (value: number) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type="number"
          className="input !py-1.5 !pr-9 text-sm tabular-nums"
          value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
          step={step}
          min={min}
          max={max}
          disabled={disabled}
          onChange={e => e.target.value !== '' && onChange(Number(e.target.value))}
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px]" style={{ color: 'var(--text-faint)' }}>{unit}</span>
      </div>
    </div>
  )
}

/** A color picker whose empty value means "automatic" (follow the accent or the default). */
export function ColorField({ label, value, fallback, onChange }: { label: string; value: string; fallback: string; onChange: (color: string) => void }) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm" style={{ color: 'var(--text)' }}>{label}</label>
      <div className="flex items-center gap-2">
        {value ? (
          <button type="button" onClick={() => onChange('')} className="text-xs font-medium" style={{ color: 'var(--accent-text)' }}>
            Auto
          </button>
        ) : (
          <span className="text-xs" style={{ color: 'var(--text-faint)' }}>Auto</span>
        )}
        <input
          id={id}
          type="color"
          value={value || fallback}
          onChange={e => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border bg-transparent p-0"
          style={{ borderColor: 'var(--border-strong)' }}
        />
      </div>
    </div>
  )
}

export function SelectField<T extends string>({
  label,
  options,
  value,
  onChange
}: {
  label: string
  options: Array<{ id: T; label: string }>
  value: T
  onChange: (value: T) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <select id={id} className="input" value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(option => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm" style={{ color: 'var(--text)' }}>
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 flex-shrink-0 rounded-full transition-colors"
        style={{ background: checked ? 'var(--accent)' : 'var(--border-strong)' }}
      >
        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all" style={{ left: checked ? '1.375rem' : '0.125rem' }} />
      </button>
    </label>
  )
}

/** A titled group of related controls that folds away, so only the settings in use take up room. */
export function ControlGroup({ title, hint, defaultOpen = false, children }: { title: string; hint?: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details className="control-group surface group" open={defaultOpen}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
        <span>
          <span className="block text-sm font-semibold" style={{ color: 'var(--text)' }}>{title}</span>
          {hint && <span className="mt-0.5 block text-xs" style={{ color: 'var(--text-faint)' }}>{hint}</span>}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 transition-transform group-open:rotate-180" style={{ color: 'var(--text-faint)' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="space-y-4 border-t px-4 pb-4 pt-4" style={{ borderColor: 'var(--border)' }}>{children}</div>
    </details>
  )
}
