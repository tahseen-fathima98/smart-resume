'use client'
import { useRef, useState } from 'react'
import { ControlGroup } from '@/components/ui/Controls'
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon } from '@/components/ui/Icons'
import {
  defaultSectionLabel,
  listPlacements,
  MAX_TITLE_LENGTH,
  moveSection,
  settleLayout,
  shiftSection,
  type SectionPlacement
} from '@/lib/customLayout'
import type { CustomLayout, ResumeData, SectionKey } from '@/lib/types'

type Where = SectionPlacement['where']
type DropTarget = { where: Where; index: number }

type Props = {
  resume: ResumeData
  onChange: (layout: CustomLayout) => void
}

/**
 * Where every section goes. Rows can be dragged between the main column, the sidebar and the hidden
 * list, reordered, renamed, or moved with the buttons (which also work from the keyboard).
 */
export default function SectionArranger({ resume, onChange }: Props) {
  const twoColumns = resume.custom.columns !== 'one'
  const placements = listPlacements(resume)
  const [dragging, setDragging] = useState<SectionKey | null>(null)
  const [over, setOver] = useState<DropTarget | null>(null)
  // The drop handler reads refs, not state: dragover updates are batched by React, and a drop must
  // always see the latest hovered position however quickly the events arrive.
  const draggingRef = useRef<SectionKey | null>(null)
  const overRef = useRef<DropTarget | null>(null)
  const startDrag = (key: SectionKey | null) => {
    draggingRef.current = key
    setDragging(key)
  }
  const hover = (target: DropTarget | null) => {
    overRef.current = target
    setOver(target)
  }

  // All moves start from a layout whose lists match what is on screen, so indices line up.
  const settled = settleLayout(resume)
  const keysIn = (where: Where) => placements.filter(p => p.where === where).map(p => p.key)

  const drop = () => {
    const key = draggingRef.current
    const target = overRef.current
    if (key && target) {
      const from = keysIn(target.where).indexOf(key)
      // Removing the dragged row from above the drop point shifts everything after it up by one.
      const index = from !== -1 && from < target.index ? target.index - 1 : target.index
      onChange(moveSection(settled, key, target.where, index))
    }
    startDrag(null)
    hover(null)
  }

  const setTitle = (key: SectionKey, title: string) => {
    const titles = { ...resume.custom.titles }
    if (title.trim()) titles[key] = title
    else delete titles[key]
    onChange({ ...resume.custom, titles })
  }

  const row = (key: SectionKey, where: Where, index: number) => {
    const label = defaultSectionLabel(key, resume.extraSections)
    const isDropBefore = over?.where === where && over.index === index
    return (
      <li
        key={key}
        draggable
        onDragStart={event => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', key)
          startDrag(key)
        }}
        onDragEnd={() => {
          startDrag(null)
          hover(null)
        }}
        onDragOver={event => {
          event.preventDefault()
          event.stopPropagation()
          const box = event.currentTarget.getBoundingClientRect()
          hover({ where, index: event.clientY < box.top + box.height / 2 ? index : index + 1 })
        }}
        className="relative flex items-center gap-2 rounded-lg px-2 py-1.5"
        style={{ background: 'var(--bg-muted)', opacity: dragging === key ? 0.4 : where === 'hidden' ? 0.65 : 1, boxShadow: isDropBefore ? '0 -2px 0 0 var(--accent)' : undefined }}
        data-section={key}
      >
        <span className="cursor-grab select-none px-1 text-sm leading-none" style={{ color: 'var(--text-faint)' }} aria-hidden="true" title="Drag to move">⠿</span>

        {key === 'contact' ? (
          <span className="min-w-0 flex-1 truncate text-sm" style={{ color: 'var(--text)' }}>{label}</span>
        ) : (
          <input
            value={resume.custom.titles[key] ?? ''}
            placeholder={label}
            maxLength={MAX_TITLE_LENGTH}
            onChange={event => setTitle(key, event.target.value)}
            aria-label={`Title for ${label}`}
            className="min-w-0 flex-1 rounded bg-transparent px-1.5 py-0.5 text-sm outline-none focus:ring-1"
            style={{ color: 'var(--text)', ['--tw-ring-color' as string]: 'var(--accent)' }}
          />
        )}

        {where !== 'hidden' && (
          <>
            <IconButton label={`Move ${label} up`} onClick={() => onChange(shiftSection(settled, key, -1))}>↑</IconButton>
            <IconButton label={`Move ${label} down`} onClick={() => onChange(shiftSection(settled, key, 1))}>↓</IconButton>
            {twoColumns && (
              <IconButton label={where === 'main' ? `Move ${label} to the sidebar` : `Move ${label} to the main column`} onClick={() => onChange(moveSection(settled, key, where === 'main' ? 'sidebar' : 'main'))}>
                {(where === 'main') === (resume.custom.columns === 'left') ? <ArrowLeftIcon size={13} /> : <ArrowRightIcon size={13} />}
              </IconButton>
            )}
          </>
        )}

        <button
          type="button"
          onClick={() => onChange(moveSection(settled, key, where === 'hidden' ? 'main' : 'hidden'))}
          aria-label={`${where === 'hidden' ? 'Show' : 'Hide'} ${label}`}
          className="rounded px-1.5 py-1 text-xs font-medium"
          style={{ color: where === 'hidden' ? 'var(--accent-text)' : 'var(--text-faint)' }}
        >
          {where === 'hidden' ? 'Show' : <CloseIcon size={13} />}
        </button>
      </li>
    )
  }

  const group = (title: string, where: Where, always = false) => {
    const keys = keysIn(where)
    // While dragging, every list shows up so a row can be dropped into an empty one.
    if (keys.length === 0 && !always && !dragging) return null
    const endActive = over?.where === where && over.index === keys.length
    return (
      <div>
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>{title}</p>
        <ul
          className="min-h-[2rem] space-y-1.5 rounded-lg"
          onDragOver={event => {
            event.preventDefault()
            hover({ where, index: keys.length })
          }}
          onDrop={event => {
            event.preventDefault()
            drop()
          }}
          style={{ boxShadow: endActive ? '0 2px 0 0 var(--accent)' : undefined }}
        >
          {keys.map((key, index) => row(key, where, index))}
          {keys.length === 0 && (
            <li className="rounded-lg border border-dashed px-3 py-2 text-center text-xs" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-faint)' }}>
              Drop a section here
            </li>
          )}
        </ul>
      </div>
    )
  }

  return (
    <ControlGroup
      title="Sections"
      hint={twoColumns ? 'Drag sections between the columns, reorder them, rename them, or hide them.' : 'Drag to reorder, rename sections, or hide the ones you do not need.'}
    >
      {twoColumns ? (
        <>
          {group('Main column', 'main', true)}
          {group('Sidebar', 'sidebar', true)}
        </>
      ) : (
        group('Sections', 'main', true)
      )}
      {group('Hidden', 'hidden')}
    </ControlGroup>
  )
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-6 w-6 items-center justify-center rounded text-xs transition-colors hover:bg-[var(--border)]"
      style={{ color: 'var(--text-muted)' }}
    >
      {children}
    </button>
  )
}
