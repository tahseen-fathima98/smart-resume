'use client'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import ResumeDocument from '@/components/resume/ResumeDocument'
import { BLOCK_ID_ATTR } from '@/components/resume/canvas/CanvasBlockView'
import { ColorField, ControlGroup, Toggle } from '@/components/ui/Controls'
import Menu, { type MenuItem } from '@/components/ui/Menu'
import {
  alignToPage,
  BLOCK_LABELS,
  buildCanvasFromCustom,
  defaultCanvas,
  findOverlaps,
  findPageCrossings,
  heightOf,
  isContentBlock,
  MAX_BLOCKS,
  MAX_PAGES,
  newBlock,
  newSectionBlock,
  normalizeCanvas,
  sectionsMissingFromCanvas,
  snapAxis,
  snapLines,
  tidyLayout,
  type AlignMode,
  type Heights
} from '@/lib/canvas'
import { defaultSectionLabel, sectionTitle } from '@/lib/customLayout'
import { PX_PER_MM, pageMetrics } from '@/lib/page'
import type { CanvasBlock, CanvasBlockType, CanvasLayout, ResumeData, SectionKey } from '@/lib/types'
import CustomizePanel from '../CustomizePanel'
import CanvasInspector from './CanvasInspector'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

type DragMode = 'move' | 'w' | 'e' | 's'
type Drag = { id: string; mode: DragMode; startX: number; startY: number; origin: CanvasBlock; heightMm: number; lines: ReturnType<typeof snapLines> }
type Guides = { x: number[]; y: number[] }

const NO_GUIDES: Guides = { x: [], y: [] }
const MIN_WIDTH_MM = 6
const SNAP_PX = 6

/**
 * A design canvas for the resume. Every block sits at an exact position on the page and can be
 * dragged, resized and styled; the page shown here is the real document, so it prints exactly
 * as it looks. Guides and snapping make alignment easy; warnings catch overlaps and page breaks.
 */
export default function CanvasEditor({ resume, onChange }: Props) {
  const page = pageMetrics(resume.design.pageSize)
  const canvas = resume.canvas
  const [draft, setDraft] = useState<CanvasLayout | null>(null)
  const display = draft ?? canvas
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [heights, setHeights] = useState<Heights>({})
  const [guides, setGuides] = useState<Guides>(NO_GUIDES)
  const [zoom, setZoom] = useState(1)
  const [fit, setFit] = useState(1)
  const [needsTidy, setNeedsTidy] = useState(false)

  const viewportRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const draftRef = useRef<CanvasLayout | null>(null)

  const scale = fit * zoom
  const mmPerPx = 1 / (PX_PER_MM * scale)
  const selected = display.blocks.find(block => block.id === selectedId) ?? null

  // The document drawn on the stage is the real one, with the block being dragged applied live.
  const docResume = useMemo<ResumeData>(() => ({ ...resume, template: 'canvas', canvas: display }), [resume, display])

  const commit = (next: CanvasLayout) => onChange({ template: 'canvas', canvas: normalizeCanvas(next) })
  const updateBlock = (id: string, patch: Partial<CanvasBlock>) => commit({ ...canvas, blocks: canvas.blocks.map(block => (block.id === id ? { ...block, ...patch } : block)) })
  const renameSection = (key: SectionKey, title: string) => {
    const titles = { ...resume.custom.titles }
    if (title.trim()) titles[key] = title
    else delete titles[key]
    onChange({ custom: { ...resume.custom, titles } })
  }

  // Fit the page to the available width.
  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = () => setFit(Math.min(1.1, Math.max(0.35, (viewport.clientWidth - 32) / page.widthPx)))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [page.widthPx])

  // Measure how tall each block really is (content blocks size themselves), after every render.
  useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const next: Heights = {}
    stage.querySelectorAll<HTMLElement>(`[${BLOCK_ID_ATTR}]`).forEach(element => {
      next[element.getAttribute(BLOCK_ID_ATTR) as string] = element.offsetHeight / PX_PER_MM
    })
    setHeights(previous => {
      const keys = Object.keys(next)
      const same = keys.length === Object.keys(previous).length && keys.every(key => Math.abs((previous[key] ?? -1) - next[key]) < 0.2)
      return same ? previous : next
    })
  })

  // After a canvas is built from the design, fix the estimated positions as soon as real heights are known.
  useEffect(() => {
    if (!needsTidy) return
    const content = canvas.blocks.filter(isContentBlock)
    if (content.length === 0 || !content.every(block => heights[block.id] !== undefined)) return
    setNeedsTidy(false)
    commit(tidyLayout(canvas, heights, page.heightMm))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsTidy, heights, canvas])

  // ---------------------------------------------------------------------------
  // Pointer interaction
  // ---------------------------------------------------------------------------

  const startDrag = (event: React.PointerEvent, block: CanvasBlock, mode: DragMode) => {
    event.stopPropagation()
    event.preventDefault()
    setSelectedId(block.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      id: block.id,
      mode,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...block },
      heightMm: heightOf(block, heights),
      lines: snapLines(canvas, block.id, heights, page.widthMm, page.heightMm, resume.custom.margin)
    }
    stageRef.current?.focus({ preventScroll: true })
  }

  const moveDrag = (event: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.startX) * mmPerPx
    const dy = (event.clientY - drag.startY) * mmPerPx
    const snapping = canvas.snap && !event.altKey
    const threshold = SNAP_PX * mmPerPx
    const { origin, heightMm, lines } = drag
    const next: CanvasBlock = { ...origin }
    const gx: number[] = []
    const gy: number[] = []

    // Moves an edge (or the centre) onto a nearby guide line; otherwise onto the 1 mm grid.
    const snapTo = (edges: number[], candidates: number[], found: number[]) => {
      const hit = snapping ? snapAxis(edges, candidates, threshold) : null
      if (hit) found.push(hit.guide)
      return hit ? hit.delta : 0
    }

    if (drag.mode === 'move') {
      let x = origin.x + dx
      let y = origin.y + dy
      x += snapTo([x, x + origin.w / 2, x + origin.w], lines.xs, gx)
      y += snapTo([y, y + heightMm / 2, y + heightMm], lines.ys, gy)
      next.x = snapping && gx.length === 0 ? Math.round(x) : x
      next.y = snapping && gy.length === 0 ? Math.round(y) : y
    } else if (drag.mode === 'e') {
      let w = origin.w + dx
      w += snapTo([origin.x + w], lines.xs, gx)
      next.w = Math.max(MIN_WIDTH_MM, w)
    } else if (drag.mode === 'w') {
      let x = origin.x + dx
      x += snapTo([x], lines.xs, gx)
      const right = origin.x + origin.w
      next.x = Math.min(x, right - MIN_WIDTH_MM)
      next.w = right - next.x
    } else {
      let h = heightMm + dy
      h += snapTo([origin.y + h], lines.ys, gy)
      next.h = Math.max(1, h)
    }

    const nextCanvas = { ...canvas, blocks: canvas.blocks.map(block => (block.id === origin.id ? next : block)) }
    draftRef.current = nextCanvas
    setDraft(nextCanvas)
    setGuides({ x: gx, y: gy })
  }

  const endDrag = () => {
    if (dragRef.current && draftRef.current) commit(draftRef.current)
    dragRef.current = null
    draftRef.current = null
    setDraft(null)
    setGuides(NO_GUIDES)
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  const topZ = () => Math.max(0, ...canvas.blocks.map(block => block.z))
  const visibleTopMm = () => Math.max(0, (viewportRef.current?.scrollTop ?? 0) * mmPerPx)

  const addBlock = (block: CanvasBlock) => {
    if (canvas.blocks.length >= MAX_BLOCKS) return
    const placed = { ...block, y: block.y + visibleTopMm(), z: block.type === 'shape' ? block.z : topZ() + 1 }
    commit({ ...canvas, blocks: [...canvas.blocks, placed] })
    setSelectedId(placed.id)
  }
  const addType = (type: CanvasBlockType) => addBlock(newBlock(type, { x: resume.custom.margin, y: 20 }))

  const remove = (id: string) => {
    commit({ ...canvas, blocks: canvas.blocks.filter(block => block.id !== id) })
    setSelectedId(null)
  }
  const duplicate = (block: CanvasBlock) => addBlock({ ...block, id: newBlock('text').id, x: block.x + 5, y: block.y + 5 - visibleTopMm() })
  const align = (mode: AlignMode) => selected && updateBlock(selected.id, alignToPage(selected, mode, page.widthMm, resume.custom.margin))

  const startFromDesign = () => {
    setSelectedId(null)
    setNeedsTidy(true)
    commit(buildCanvasFromCustom(resume))
  }
  const startBlank = () => {
    const blocks = [newBlock('name', { x: resume.custom.margin, y: resume.custom.marginY, w: page.widthMm - resume.custom.margin * 2 })]
    commit({ ...defaultCanvas(), blocks })
  }
  const tidy = () => commit(tidyLayout(canvas, heights, page.heightMm))

  const onKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || !selected) return
    const step = event.shiftKey ? 5 : event.altKey ? 0.2 : 1
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }

    if (arrows[event.key]) {
      event.preventDefault()
      updateBlock(selected.id, { x: selected.x + arrows[event.key][0], y: selected.y + arrows[event.key][1] })
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      remove(selected.id)
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      event.preventDefault()
      duplicate(selected)
    } else if (event.key === 'Escape') {
      setSelectedId(null)
    }
  }

  // ---------------------------------------------------------------------------
  // Warnings
  // ---------------------------------------------------------------------------

  const overlaps = findOverlaps(canvas.blocks, heights)
  const crossings = findPageCrossings(canvas.blocks, heights, page.heightMm)
  const missing = sectionsMissingFromCanvas(resume)
  const bottom = Math.max(0, ...canvas.blocks.filter(isContentBlock).map(block => block.y + heightOf(block, heights)))
  const pagesNeeded = Math.ceil(bottom / page.heightMm)
  const label = (block: CanvasBlock) => (block.type === 'section' && block.section ? sectionTitle(resume, block.section) : BLOCK_LABELS[block.type])

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (canvas.blocks.length === 0) {
    return (
      <div className="surface mx-auto max-w-xl space-y-4 p-8 text-center">
        <h3 className="text-lg font-semibold tracking-tight" style={{ color: 'var(--text)' }}>Design your page, block by block</h3>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          The canvas lets you drag every part of your resume to exactly where you want it, resize it, and add shapes, lines and text of your own.
        </p>
        <p className="text-xs sm:hidden" style={{ color: 'var(--text-faint)' }}>Dragging and resizing works best on a tablet or computer.</p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={startFromDesign} className="btn btn-primary">Start from my current design</button>
          <button type="button" onClick={startBlank} className="btn btn-outline">Start with a blank page</button>
        </div>
      </div>
    )
  }

  const totalHeightPx = display.pages * page.heightPx
  const handle = 9 / scale
  const sorted = [...display.blocks].sort((a, b) => a.z - b.z)
  const sectionChoices = (block: CanvasBlock): SectionKey[] => [...(block.section ? [block.section] : []), ...missing]

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-3">
        <Toolbar
          canvas={canvas}
          selected={selected}
          missing={missing}
          resume={resume}
          zoom={zoom}
          onAddType={addType}
          onAddSection={key => addBlock(newSectionBlock(key, { x: resume.custom.margin, y: 20, w: page.widthMm - resume.custom.margin * 2 }))}
          onAlign={align}
          onZ={delta => selected && updateBlock(selected.id, { z: selected.z + delta })}
          onDuplicate={() => selected && duplicate(selected)}
          onDelete={() => selected && remove(selected.id)}
          onPages={delta => commit({ ...canvas, pages: Math.min(MAX_PAGES, Math.max(1, canvas.pages + delta)) })}
          onZoom={setZoom}
          onTidy={tidy}
          onReset={() => window.confirm('Rebuild the canvas from your Build-your-own design? Your current canvas will be replaced.') && startFromDesign()}
        />

        <div ref={viewportRef} className="surface-muted overflow-auto p-4" style={{ maxHeight: '78vh' }} onPointerDown={() => setSelectedId(null)}>
          <div
            ref={stageRef}
            tabIndex={0}
            onKeyDown={onKeyDown}
            aria-label="Resume canvas"
            className="relative mx-auto outline-none"
            style={{ width: page.widthPx * scale, height: totalHeightPx * scale }}
          >
            <div style={{ width: page.widthPx, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative' }} className="resume-sheet-inner">
              <ResumeDocument resume={docResume} />

              {/* Everything below is editing chrome: it never reaches the PDF. */}
              {Array.from({ length: display.pages - 1 }, (_, index) => (
                <div key={`break-${index}`} className="pointer-events-none absolute left-0 right-0 border-t border-dashed" style={{ top: (index + 1) * page.heightPx, borderColor: 'rgba(100,116,139,0.6)' }}>
                  <span className="absolute right-2 top-1 rounded bg-slate-600/80 px-1.5 py-0.5 text-[10px] font-medium text-white" style={{ fontSize: 10 / scale }}>
                    Page {index + 2}
                  </span>
                </div>
              ))}

              {sorted.map(block => {
                const isSelected = block.id === selectedId
                const heightPx = heightOf(block, heights) * PX_PER_MM
                return (
                  <div
                    key={block.id}
                    data-handle-for={block.id}
                    onPointerDown={event => startDrag(event, block, 'move')}
                    onPointerMove={moveDrag}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    title={label(block)}
                    style={{
                      position: 'absolute',
                      left: block.x * PX_PER_MM,
                      top: block.y * PX_PER_MM,
                      width: block.w * PX_PER_MM,
                      height: heightPx,
                      zIndex: 1000 + block.z,
                      cursor: 'move',
                      touchAction: 'none',
                      outline: isSelected ? `${2 / scale}px solid #2563eb` : undefined,
                      outlineOffset: 0
                    }}
                    className={isSelected ? '' : 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-400/70'}
                  >
                    {isSelected && (
                      <>
                        <Handle side="w" size={handle} onPointerDown={event => startDrag(event, block, 'w')} onPointerMove={moveDrag} onPointerUp={endDrag} />
                        <Handle side="e" size={handle} onPointerDown={event => startDrag(event, block, 'e')} onPointerMove={moveDrag} onPointerUp={endDrag} />
                        <Handle side="s" size={handle} onPointerDown={event => startDrag(event, block, 's')} onPointerMove={moveDrag} onPointerUp={endDrag} />
                        <span
                          className="pointer-events-none absolute left-0 rounded bg-blue-600 px-1.5 py-0.5 font-medium text-white"
                          style={{ top: -22 / scale, fontSize: 11 / scale, whiteSpace: 'nowrap' }}
                        >
                          {Math.round(block.x * 10) / 10}, {Math.round(block.y * 10) / 10} · {Math.round(block.w * 10) / 10} × {Math.round(heightOf(block, heights) * 10) / 10} mm
                        </span>
                      </>
                    )}
                    {!resume.photo && block.type === 'photo' && (
                      <div className="flex h-full w-full items-center justify-center rounded border border-dashed text-center" style={{ borderColor: '#94a3b8', color: '#64748b', fontSize: 11 }}>
                        Photo
                        <br />
                        (add one in Profile)
                      </div>
                    )}
                  </div>
                )
              })}

              {guides.x.map(x => (
                <div key={`gx-${x}`} className="pointer-events-none absolute top-0 bottom-0" style={{ left: x * PX_PER_MM, width: 1 / scale, background: '#ec4899', zIndex: 3000 }} />
              ))}
              {guides.y.map(y => (
                <div key={`gy-${y}`} className="pointer-events-none absolute left-0 right-0" style={{ top: y * PX_PER_MM, height: 1 / scale, background: '#ec4899', zIndex: 3000 }} />
              ))}
            </div>
          </div>
        </div>

        <Warnings
          overlaps={overlaps.map(([a, b]) => `${label(a)} overlaps ${label(b)}`)}
          crossings={crossings.map(label)}
          needsMorePages={pagesNeeded > canvas.pages && pagesNeeded <= MAX_PAGES}
          missing={missing.map(key => defaultSectionLabel(key, resume.extraSections))}
          onTidy={tidy}
          onAddPage={() => commit({ ...canvas, pages: Math.min(MAX_PAGES, canvas.pages + 1) })}
        />
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:self-start xl:overflow-y-auto">
        {selected ? (
          <ControlGroup title="Selected block" defaultOpen>
            <CanvasInspector
              block={selected}
              resume={resume}
              measuredHeight={heights[selected.id] ?? 0}
              sectionChoices={sectionChoices(selected)}
              onChange={patch => updateBlock(selected.id, patch)}
              onRenameSection={renameSection}
            />
          </ControlGroup>
        ) : (
          <ControlGroup title="Nothing selected" defaultOpen hint="Click a block on the page to move, resize and style it. Arrow keys nudge it by 1 mm (Shift for 5 mm, Alt for 0.2 mm). Hold Alt while dragging to turn snapping off.">
            <></>
          </ControlGroup>
        )}

        <ControlGroup title="Canvas" hint="Snapping and page color.">
          <Toggle label="Snap to guides and a 1 mm grid" checked={canvas.snap} onChange={snap => commit({ ...canvas, snap })} />
          <ColorField label="Page color" value={canvas.background} fallback="#ffffff" onChange={background => commit({ ...canvas, background })} />
        </ControlGroup>

        <ControlGroup title="Layers" hint="Top of the list is in front.">
          <ul className="space-y-1">
            {[...canvas.blocks].sort((a, b) => b.z - a.z).map(block => (
              <li key={block.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(block.id)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm"
                  style={{ background: block.id === selectedId ? 'var(--accent-soft)' : 'var(--bg-muted)', color: block.id === selectedId ? 'var(--accent-text)' : 'var(--text)' }}
                >
                  <span className="truncate">{label(block)}</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>{Math.round(block.y)} mm</span>
                </button>
              </li>
            ))}
          </ul>
        </ControlGroup>

        <CustomizePanel resume={resume} onChange={onChange} mode="canvas" />
      </aside>
    </div>
  )
}

function Handle({ side, size, ...events }: { side: 'w' | 'e' | 's'; size: number } & Pick<React.HTMLAttributes<HTMLDivElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp'>) {
  const position: React.CSSProperties =
    side === 'w' ? { left: -size / 2, top: '50%', marginTop: -size / 2, cursor: 'ew-resize' }
    : side === 'e' ? { right: -size / 2, top: '50%', marginTop: -size / 2, cursor: 'ew-resize' }
    : { bottom: -size / 2, left: '50%', marginLeft: -size / 2, cursor: 'ns-resize' }
  return <div data-handle={side} {...events} style={{ position: 'absolute', width: size, height: size, background: '#fff', border: `${1.5 / (size / 9)}px solid #2563eb`, borderRadius: 2, touchAction: 'none', ...position }} />
}

// ---------------------------------------------------------------------------
// Toolbar and warnings
// ---------------------------------------------------------------------------

type ToolbarProps = {
  canvas: CanvasLayout
  selected: CanvasBlock | null
  missing: SectionKey[]
  resume: ResumeData
  zoom: number
  onAddType: (type: CanvasBlockType) => void
  onAddSection: (key: SectionKey) => void
  onAlign: (mode: AlignMode) => void
  onZ: (delta: number) => void
  onDuplicate: () => void
  onDelete: () => void
  onPages: (delta: number) => void
  onZoom: (zoom: number) => void
  onTidy: () => void
  onReset: () => void
}

function Toolbar({ canvas, selected, missing, resume, zoom, onAddType, onAddSection, onAlign, onZ, onDuplicate, onDelete, onPages, onZoom, onTidy, onReset }: ToolbarProps) {
  const has = Boolean(selected)
  const addable: CanvasBlockType[] = ['text', 'shape', 'line', 'photo', 'contact', 'name']
  const step = 'btn btn-outline !px-2.5 !py-1.5 text-sm'

  const addItems: MenuItem[] = [
    ...addable.map(type => ({ label: BLOCK_LABELS[type], onSelect: () => onAddType(type) })),
    ...(missing.length
      ? (['divider', { heading: 'Sections not on the page' }] as MenuItem[]).concat(
          missing.map(key => ({ label: defaultSectionLabel(key, resume.extraSections), onSelect: () => onAddSection(key), hint: 'This section has content but is not on the page' }))
        )
      : [])
  ]

  const arrangeItems: MenuItem[] = [
    { label: 'Align left', onSelect: () => onAlign('left') },
    { label: 'Center', onSelect: () => onAlign('center') },
    { label: 'Align right', onSelect: () => onAlign('right') },
    { label: 'Full width', onSelect: () => onAlign('fill') },
    'divider',
    { label: 'Bring forward', onSelect: () => onZ(1) },
    { label: 'Send backward', onSelect: () => onZ(-1) },
    'divider',
    { label: 'Duplicate', onSelect: onDuplicate },
    { label: 'Delete', onSelect: onDelete, danger: true }
  ]

  return (
    <div className="surface flex flex-wrap items-center justify-between gap-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Menu label="Add" items={addItems} badge={missing.length || undefined} />
        <Menu label="Arrange" items={arrangeItems} disabled={!has} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="group" aria-label="Pages">
          <button type="button" onClick={() => onPages(-1)} disabled={canvas.pages <= 1} className={step} aria-label="Remove a page">−</button>
          <span className="min-w-[4.5rem] text-center text-sm" style={{ color: 'var(--text)' }}>{canvas.pages} {canvas.pages === 1 ? 'page' : 'pages'}</span>
          <button type="button" onClick={() => onPages(1)} disabled={canvas.pages >= MAX_PAGES} className={step} aria-label="Add a page">+</button>
        </div>
        <select className="input !w-auto !py-1.5 text-sm" value={String(zoom)} onChange={e => onZoom(Number(e.target.value))} aria-label="Zoom">
          <option value="1">Fit</option>
          <option value="1.25">125%</option>
          <option value="1.5">150%</option>
        </select>
        <Menu
          label="More"
          align="right"
          items={[
            { label: 'Fix overlaps', onSelect: onTidy, hint: 'Move content down so nothing overlaps, and off page breaks' },
            { label: 'Rebuild from my design', onSelect: onReset }
          ]}
        />
      </div>
    </div>
  )
}

function Warnings({ overlaps, crossings, needsMorePages, missing, onTidy, onAddPage }: { overlaps: string[]; crossings: string[]; needsMorePages: boolean; missing: string[]; onTidy: () => void; onAddPage: () => void }) {
  const items: Array<{ key: string; text: string; action?: { label: string; run: () => void } }> = [
    ...overlaps.slice(0, 3).map(text => ({ key: `o-${text}`, text, action: { label: 'Fix', run: onTidy } })),
    ...(crossings.length ? [{ key: 'cross', text: `${crossings.join(', ')} ${crossings.length === 1 ? 'is' : 'are'} cut by a page break.`, action: { label: 'Fix', run: onTidy } }] : []),
    ...(needsMorePages ? [{ key: 'pages', text: 'Content runs past the last page.', action: { label: 'Add a page', run: onAddPage } }] : []),
    ...(missing.length ? [{ key: 'missing', text: `Not on the page, so missing from your resume: ${missing.join(', ')}. Add them from the toolbar.` }] : [])
  ]

  if (items.length === 0) {
    return <p className="text-xs" style={{ color: 'var(--success)' }}>No overlaps, no page-break cuts, and every section with content is on the page.</p>
  }
  return (
    <ul className="space-y-1.5">
      {items.map(item => (
        <li key={item.key} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs" style={{ background: 'var(--warn-soft)', color: 'var(--warn-text)' }}>
          <span>{item.text}</span>
          {item.action && (
            <button type="button" onClick={item.action.run} className="font-semibold underline">
              {item.action.label}
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
