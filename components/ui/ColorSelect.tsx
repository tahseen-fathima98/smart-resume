'use client'
import { useEffect, useId, useRef, useState } from 'react'

type Props = {
  label: string
  /** The color in use (the template's own color when nothing was picked). */
  value: string
  presets: string[]
  /** True when the user picked this color; false when it is the template's default. */
  isCustom: boolean
  onChange: (color: string) => void
  /** Goes back to the template's own color. */
  onReset?: () => void
}

/** A compact color dropdown: a swatch button that opens a small palette with a custom picker. */
export default function ColorSelect({ label, value, presets, isCustom, onChange, onReset }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const current = value.toLowerCase()

  return (
    <div ref={root} className="relative">
      <span id={`${id}-label`} className="field-label">{label}</span>
      <button
        type="button"
        className="input flex items-center gap-2.5 text-left"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={`${id}-label`}
        onClick={() => setOpen(!open)}
      >
        <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: value, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.12)' }} />
        <span className="flex-1 truncate text-sm">{isCustom ? value.toUpperCase() : 'Default'}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: 'var(--text-faint)' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-labelledby={`${id}-label`}
          className="absolute left-0 z-40 mt-1.5 w-60 rounded-lg p-3"
          style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-lg)' }}
        >
          <div className="grid grid-cols-6 gap-2">
            {presets.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => onChange(color)}
                aria-label={`Use ${color}`}
                aria-pressed={current === color}
                className="h-7 w-7 rounded-full transition-transform hover:scale-110"
                style={{ background: color, boxShadow: current === color ? '0 0 0 2px var(--bg-raised), 0 0 0 4px var(--accent)' : 'inset 0 0 0 1px rgba(0,0,0,0.1)' }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
            <label className="flex cursor-pointer items-center gap-2 text-sm" style={{ color: 'var(--text-muted)' }}>
              <input type="color" value={value} onChange={e => onChange(e.target.value)} className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0" aria-label="Pick any color" />
              Custom…
            </label>
            {onReset && isCustom && (
              <button type="button" onClick={onReset} className="text-xs font-medium" style={{ color: 'var(--accent-text)' }}>
                Use default
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
