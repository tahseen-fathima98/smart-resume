'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { canonicalFont, FONT_CATALOG, FONT_CATEGORIES } from '@/lib/fonts'
import type { FontId, FontKey } from '@/lib/types'

type Props = {
  label: string
  value: FontId
  onChange: (id: FontKey) => void
}

/**
 * A dropdown for choosing a font. Every option is drawn in its own typeface, grouped by kind, so the choice is made by
 * looking. Works with the mouse and the keyboard (arrows, Home/End, Enter, Escape, type-ahead on the first letter).
 */
export default function FontSelect({ label, value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const current = FONT_CATALOG.find(font => font.id === canonicalFont(value)) ?? FONT_CATALOG[0]
  const [active, setActive] = useState(current.id)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const id = useId()

  // Closes on a click anywhere else.
  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  // Keeps the highlighted option in view.
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const choose = (font: FontKey) => {
    onChange(font)
    setOpen(false)
    root.current?.querySelector('button')?.focus()
  }

  const move = (step: number) => {
    const index = FONT_CATALOG.findIndex(font => font.id === active)
    setActive(FONT_CATALOG[Math.min(FONT_CATALOG.length - 1, Math.max(0, index + step))].id)
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setOpen(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) {
        setActive(current.id)
        setOpen(true)
      } else move(event.key === 'ArrowDown' ? 1 : -1)
    } else if (event.key === 'Home' || event.key === 'End') {
      if (open) {
        event.preventDefault()
        setActive(FONT_CATALOG[event.key === 'Home' ? 0 : FONT_CATALOG.length - 1].id)
      }
    } else if ((event.key === 'Enter' || event.key === ' ') && open) {
      event.preventDefault()
      choose(active)
    } else if (event.key.length === 1 && /\p{L}/u.test(event.key)) {
      const next = FONT_CATALOG.find(font => font.label.toLowerCase().startsWith(event.key.toLowerCase()))
      if (next) {
        setOpen(true)
        setActive(next.id)
      }
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <span id={`${id}-label`} className="field-label">{label}</span>
      <button
        type="button"
        className="input flex items-center justify-between gap-3 text-left"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label`}
        onClick={() => {
          setActive(current.id)
          setOpen(!open)
        }}
        style={{ fontFamily: current.family }}
      >
        <span className="truncate">{current.label}</span>
        <Chevron open={open} />
      </button>

      {open && (
        <ul
          ref={list}
          role="listbox"
          aria-labelledby={`${id}-label`}
          className="absolute left-0 right-0 z-40 mt-1.5 max-h-72 overflow-y-auto rounded-lg py-1.5"
          style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-lg)' }}
        >
          {FONT_CATEGORIES.map(category => (
            <li key={category} role="presentation">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>{category}</p>
              <ul role="presentation">
                {FONT_CATALOG.filter(font => font.category === category).map(font => {
                  const selected = font.id === current.id
                  const highlighted = font.id === active
                  return (
                    <li
                      key={font.id}
                      role="option"
                      aria-selected={selected}
                      data-active={highlighted}
                      onMouseEnter={() => setActive(font.id)}
                      onClick={() => choose(font.id)}
                      className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-[0.95rem]"
                      style={{ fontFamily: font.family, background: highlighted ? 'var(--accent-soft)' : undefined, color: selected ? 'var(--accent-text)' : 'var(--text)' }}
                    >
                      <span className="truncate">{font.label}</span>
                      {selected && <Check />}
                    </li>
                  )
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0, color: 'var(--text-faint)', transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 120ms' }}>
    <path d="M6 9l6 6 6-6" />
  </svg>
)

const Check = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flexShrink: 0 }}>
    <path d="M5 12l5 5 9-10" />
  </svg>
)
