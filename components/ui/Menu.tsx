'use client'
import { useEffect, useRef, useState } from 'react'

export type MenuItem = { label: string; onSelect: () => void; disabled?: boolean; hint?: string; danger?: boolean } | { heading: string } | 'divider'

type Props = {
  label: React.ReactNode
  items: MenuItem[]
  disabled?: boolean
  align?: 'left' | 'right'
  /** Shown on the button, e.g. how many sections are waiting to be added. */
  badge?: number
}

/** A button that opens a short list of actions. Closes on a choice, a click elsewhere or Escape. */
export default function Menu({ label, items, disabled, align = 'left', badge }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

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

  return (
    <div ref={root} className="relative">
      <button type="button" className="btn btn-outline !px-3 !py-1.5 text-sm" disabled={disabled} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
        {badge ? (
          <span className="ml-0.5 rounded-full px-1.5 text-[11px] font-semibold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>{badge}</span>
        ) : null}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: 'var(--text-faint)' }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-40 mt-1.5 min-w-[13rem] rounded-lg py-1.5 ${align === 'right' ? 'right-0' : 'left-0'}`}
          style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-lg)' }}
        >
          {items.map((item, index) => {
            if (item === 'divider') return <div key={index} className="my-1.5 h-px" style={{ background: 'var(--border)' }} />
            if ('heading' in item) {
              return (
                <p key={index} className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>
                  {item.heading}
                </p>
              )
            }
            return (
              <button
                key={index}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                title={item.hint}
                onClick={() => {
                  setOpen(false)
                  item.onSelect()
                }}
                className="menu-item block w-full px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-40"
                style={{ color: item.danger ? 'var(--danger)' : 'var(--text)' }}
              >
                {item.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
