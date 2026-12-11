import { isDarkColor, isSectionKey, resolveSections } from './customLayout'
import { createId } from './id'
import { pageMetrics } from './page'
import { getTemplate } from './templates'
import type { Align, CanvasBlock, CanvasBlockType, CanvasLayout, ResumeData, SectionKey } from './types'

// ---------------------------------------------------------------------------
// Limits and defaults
// ---------------------------------------------------------------------------

export const MAX_BLOCKS = 80
export const MAX_PAGES = 4
const PX_TO_MM = 25.4 / 96

export const BLOCK_LIMITS = {
  x: { min: -30, max: 260 },
  y: { min: -30, max: 1300 },
  w: { min: 3, max: 260 },
  h: { min: 0, max: 1300 },
  z: { min: 0, max: 200 },
  scale: { min: 0.6, max: 2.4 },
  padding: { min: 0, max: 20 },
  radius: { min: 0, max: 60 },
  opacity: { min: 0.05, max: 1 }
} as const

const BLOCK_TYPES: CanvasBlockType[] = ['name', 'contact', 'photo', 'section', 'text', 'shape', 'line']

export const BLOCK_LABELS: Record<CanvasBlockType, string> = {
  name: 'Name and title',
  contact: 'Contact details',
  photo: 'Photo',
  section: 'Section',
  text: 'Text box',
  shape: 'Shape',
  line: 'Line'
}

/** Blocks that carry resume content and must not be drawn over each other. Shapes and lines are decoration. */
export const isContentBlock = (block: CanvasBlock) => block.type !== 'shape' && block.type !== 'line'

export const defaultCanvas = (): CanvasLayout => ({ pages: 1, background: '', snap: true, blocks: [] })

// ---------------------------------------------------------------------------
// Block factories
// ---------------------------------------------------------------------------

const blockBase = (type: CanvasBlockType): CanvasBlock => ({
  id: createId(),
  type,
  x: 20,
  y: 20,
  w: 80,
  h: 0,
  z: 2,
  align: 'left',
  scale: 1,
  color: '',
  background: '',
  padding: 0,
  radius: 0,
  opacity: 1,
  text: ''
})

export const newBlock = (type: CanvasBlockType, patch: Partial<CanvasBlock> = {}): CanvasBlock => {
  const defaults: Partial<CanvasBlock> =
    type === 'text' ? { w: 70, text: 'Your text here' }
    : type === 'shape' ? { w: 60, h: 40, z: 0, background: '#e2e8f0', radius: 8 }
    : type === 'line' ? { w: 80, h: 0.6, z: 1 }
    : type === 'photo' ? { w: 34, h: 34, z: 3 }
    : type === 'contact' ? { w: 62 }
    : type === 'name' ? { w: 120 }
    : {}
  return { ...blockBase(type), ...defaults, ...patch }
}

export const newSectionBlock = (section: SectionKey, patch: Partial<CanvasBlock> = {}) => newBlock('section', { section, ...patch })

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const num = (value: unknown, limit: { min: number; max: number }, fallback: number) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(limit.max, Math.max(limit.min, n))
}
const hex = (value: unknown) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '')
const align = (value: unknown): Align => (value === 'center' || value === 'right' ? value : 'left')

/** Coerces untrusted input into a canvas that is always safe to render. */
export function normalizeCanvas(input: unknown): CanvasLayout {
  const raw = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const d = defaultCanvas()
  const seen = new Set<string>()

  const blocks: CanvasBlock[] = []
  for (const item of Array.isArray(raw.blocks) ? raw.blocks.slice(0, MAX_BLOCKS) : []) {
    const b = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    const type = BLOCK_TYPES.find(t => t === b.type)
    if (!type) continue
    if (type === 'section' && !isSectionKey(b.section)) continue

    let id = typeof b.id === 'string' && b.id ? b.id.slice(0, 80) : createId()
    if (seen.has(id)) id = createId()
    seen.add(id)

    const base = blockBase(type)
    blocks.push({
      id,
      type,
      section: type === 'section' ? (b.section as SectionKey) : undefined,
      x: num(b.x, BLOCK_LIMITS.x, base.x),
      y: num(b.y, BLOCK_LIMITS.y, base.y),
      w: num(b.w, BLOCK_LIMITS.w, base.w),
      h: num(b.h, BLOCK_LIMITS.h, 0),
      z: Math.round(num(b.z, BLOCK_LIMITS.z, base.z)),
      align: align(b.align),
      scale: num(b.scale, BLOCK_LIMITS.scale, 1),
      color: hex(b.color),
      background: hex(b.background),
      padding: num(b.padding, BLOCK_LIMITS.padding, 0),
      radius: num(b.radius, BLOCK_LIMITS.radius, 0),
      opacity: num(b.opacity, BLOCK_LIMITS.opacity, 1),
      text: typeof b.text === 'string' ? b.text.slice(0, 1500) : ''
    })
  }

  return {
    pages: Math.round(num(raw.pages, { min: 1, max: MAX_PAGES }, d.pages)),
    background: hex(raw.background),
    snap: typeof raw.snap === 'boolean' ? raw.snap : d.snap,
    blocks
  }
}

// ---------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------

export type Heights = Record<string, number>

/** A block's height in mm: its fixed height, or the measured height of its content. */
export const heightOf = (block: CanvasBlock, heights: Heights) => (block.h > 0 ? block.h : heights[block.id] ?? 12)

const overlapsX = (a: CanvasBlock, b: CanvasBlock) => a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5

/** Pairs of content blocks that draw over each other. */
export function findOverlaps(blocks: CanvasBlock[], heights: Heights): Array<[CanvasBlock, CanvasBlock]> {
  const content = blocks.filter(isContentBlock)
  const pairs: Array<[CanvasBlock, CanvasBlock]> = []
  for (let i = 0; i < content.length; i++) {
    for (let j = i + 1; j < content.length; j++) {
      const a = content[i]
      const b = content[j]
      const overlapY = Math.min(a.y + heightOf(a, heights), b.y + heightOf(b, heights)) - Math.max(a.y, b.y)
      if (overlapsX(a, b) && overlapY > 1) pairs.push([a, b])
    }
  }
  return pairs
}

/** Content blocks that straddle the boundary between two pages, where the printer would split them. */
export function findPageCrossings(blocks: CanvasBlock[], heights: Heights, pageHeightMm: number): CanvasBlock[] {
  return blocks.filter(block => {
    if (!isContentBlock(block)) return false
    const top = block.y
    const bottom = block.y + heightOf(block, heights)
    for (let boundary = pageHeightMm; boundary < bottom; boundary += pageHeightMm) {
      if (top < boundary - 0.5 && bottom > boundary + 0.5) return true
    }
    return false
  })
}

/**
 * Pushes content down so nothing overlaps, and moves blocks that would be cut by a page break onto
 * the next page. Only vertical positions change; nothing moves sideways or up.
 */
export function tidyLayout(canvas: CanvasLayout, heights: Heights, pageHeightMm: number, options: { gap?: number; topMargin?: number } = {}): CanvasLayout {
  const gap = options.gap ?? 5
  const topMargin = options.topMargin ?? 14
  const blocks = canvas.blocks.map(block => ({ ...block }))
  const content = blocks.filter(isContentBlock).sort((a, b) => a.y - b.y || a.x - b.x)

  // Two passes: moving a block past a page break can make it overlap something new.
  for (let pass = 0; pass < 2; pass++) {
    content.forEach((block, index) => {
      for (const above of content.slice(0, index)) {
        if (overlapsX(above, block) && block.y < above.y + heightOf(above, heights) + gap && block.y >= above.y - 0.5) {
          block.y = above.y + heightOf(above, heights) + gap
        }
      }
      const height = heightOf(block, heights)
      if (height < pageHeightMm - topMargin) {
        for (let boundary = pageHeightMm; boundary < block.y + height; boundary += pageHeightMm) {
          if (block.y < boundary - 0.5 && block.y + height > boundary + 0.5) block.y = boundary + topMargin
        }
      }
    })
    content.sort((a, b) => a.y - b.y || a.x - b.x)
  }

  const bottom = Math.max(0, ...content.map(block => block.y + heightOf(block, heights))) + topMargin
  const pages = Math.min(MAX_PAGES, Math.max(canvas.pages, Math.ceil(bottom / pageHeightMm)))
  // Backdrop shapes that spanned the whole canvas keep spanning it.
  const resized = blocks.map(block =>
    block.type === 'shape' && block.h >= canvas.pages * pageHeightMm - 1 ? { ...block, h: pages * pageHeightMm } : block
  )
  return { ...canvas, pages, blocks: resized }
}

// ---------------------------------------------------------------------------
// Alignment and snapping
// ---------------------------------------------------------------------------

export type AlignMode = 'left' | 'center' | 'right' | 'fill'

/** Aligns a block to the page margins or centre. */
export function alignToPage(block: CanvasBlock, mode: AlignMode, pageWidthMm: number, margin: number): CanvasBlock {
  switch (mode) {
    case 'left':
      return { ...block, x: margin }
    case 'right':
      return { ...block, x: pageWidthMm - margin - block.w }
    case 'center':
      return { ...block, x: (pageWidthMm - block.w) / 2 }
    default:
      return { ...block, x: margin, w: pageWidthMm - margin * 2 }
  }
}

/**
 * Finds the smallest nudge that lines one of a block's edges up with one of the guide lines,
 * or null when nothing is within the threshold.
 */
export function snapAxis(edges: number[], lines: number[], threshold: number): { delta: number; guide: number } | null {
  let best: { delta: number; guide: number } | null = null
  for (const edge of edges) {
    for (const line of lines) {
      const delta = line - edge
      if (Math.abs(delta) <= threshold && (!best || Math.abs(delta) < Math.abs(best.delta))) best = { delta, guide: line }
    }
  }
  return best
}

/** The lines worth snapping to: page edges, centre, margins, page tops, and the edges of other blocks. */
export function snapLines(canvas: CanvasLayout, ignoreId: string, heights: Heights, pageWidthMm: number, pageHeightMm: number, margin: number) {
  const xs = [0, pageWidthMm / 2, pageWidthMm, margin, pageWidthMm - margin]
  const ys: number[] = []
  for (let page = 0; page <= canvas.pages; page++) ys.push(page * pageHeightMm, page * pageHeightMm + margin)

  for (const block of canvas.blocks) {
    if (block.id === ignoreId) continue
    const h = heightOf(block, heights)
    xs.push(block.x, block.x + block.w / 2, block.x + block.w)
    ys.push(block.y, block.y + h / 2, block.y + h)
  }
  return { xs, ys }
}

// ---------------------------------------------------------------------------
// Building a canvas from the user's existing design
// ---------------------------------------------------------------------------

/** Mixes a hex color with white, to get the soft tint used behind sidebars. */
export function tintHex(color: string, amount = 0.12): string {
  const n = parseInt(color.slice(1), 16)
  const mix = (channel: number) => Math.round(channel + (255 - channel) * (1 - amount))
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix)
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`
}

/** Rough height of a section in mm, good enough to place blocks before they have been measured. */
export function estimateSectionHeight(key: SectionKey, resume: ResumeData, widthMm: number): number {
  const c = resume.custom
  const lineMm = c.bodySize * c.lineHeight * PX_TO_MM
  const charsPerLine = Math.max(12, Math.floor(widthMm / (c.bodySize * PX_TO_MM * 0.5)))
  const lines = (text: string) => text.split('\n').reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charsPerLine)), 0)
  const itemGap = c.itemGap * PX_TO_MM
  const heading = (c.headingSize * 1.3 + 14) * PX_TO_MM

  switch (key) {
    case 'summary':
      return heading + lines(resume.summary) * lineMm
    case 'experience':
      return heading + resume.experiences.reduce((total, exp) => total + (2 + lines(exp.details)) * lineMm + itemGap, 0)
    case 'projects':
      return heading + resume.projects.reduce((total, project) => total + (1 + lines(project.details)) * lineMm + itemGap, 0)
    case 'education':
      return heading + resume.education.length * (3 * lineMm + itemGap)
    case 'certifications':
      return heading + resume.certifications.length * (3 * lineMm + itemGap)
    case 'skills':
      return heading + (c.skillsStyle === 'list' ? resume.skills.length * lineMm * 1.2 : Math.ceil(resume.skills.length / (widthMm > 100 ? 7 : 3)) * lineMm * 1.6)
    case 'languages':
      return heading + lines(resume.languages.map(l => l.name).join(', ')) * lineMm
    case 'contact':
      return Math.max(2, [resume.contact.email, resume.contact.phone, resume.contact.location, resume.contact.linkedin, resume.contact.website, ...resume.contact.links].filter(Boolean).length) * lineMm
    default: {
      const extra = resume.extraSections.find(section => `extra:${section.id}` === key)
      return heading + lines(extra?.details ?? '') * lineMm
    }
  }
}

/**
 * Turns the Build-your-own design (columns, header, margins...) into freeform blocks, so the canvas
 * starts from something already laid out. Sections are stacked by estimated height; the editor then
 * measures the real heights and tidies the result.
 */
export function buildCanvasFromCustom(resume: ResumeData): CanvasLayout {
  const c = resume.custom
  const { widthMm: W, heightMm: H } = pageMetrics(resume.design.pageSize)
  const accent = resume.design.accent || getTemplate('canvas').defaultAccent
  const { main, sidebar, contactInSidebar } = resolveSections(resume)

  const two = c.columns !== 'one'
  const sideLeft = c.columns === 'left'
  const sideW = (W * c.sidebarWidth) / 100
  const m = c.margin
  const my = c.marginY
  const gap = c.columnGap

  const mainX = two ? (sideLeft ? sideW + gap / 2 : m) : m
  const mainW = two ? W - sideW - m - gap / 2 : W - m * 2
  const sideX = sideLeft ? m : W - sideW + gap / 2
  const sideInnerW = sideW - m - gap / 2

  const blocks: CanvasBlock[] = []
  const band = c.header === 'band'
  const bandHex = c.bandColor || accent
  const nameHeight = c.nameSize * 1.05 * PX_TO_MM + 12
  // The header contact block shows one detail per line, so the sections below start under all of them.
  const contactHeight = contactInSidebar ? 0 : estimateSectionHeight('contact', resume, mainW) + 3
  const headerBottom = band ? my + nameHeight + contactHeight + 8 : my + nameHeight + contactHeight

  if (two && c.sidebarStyle !== 'none') {
    const solid = c.sidebarStyle === 'solid'
    const fill = c.sidebarColor || accent
    blocks.push(newBlock('shape', { x: sideLeft ? 0 : W - sideW, y: 0, w: sideW, h: H, z: 0, background: solid ? fill : tintHex(fill), radius: 0 }))
  }
  if (band) blocks.push(newBlock('shape', { x: 0, y: 0, w: W, h: headerBottom, z: 1, background: bandHex, radius: 0 }))

  const headerLight = band && isDarkColor(bandHex)
  const photoSize = c.photoSize * PX_TO_MM
  const photoAuto = c.photoPosition === 'auto'
  const photoInSidebar = resume.photo && two && !band && photoAuto
  const photoRight = resume.photo && !photoInSidebar && c.photoPosition !== 'hidden' && c.photoPosition !== 'left'

  const nameW = photoRight ? mainW - photoSize - 6 : mainW
  blocks.push(newBlock('name', { x: mainX, y: my, w: nameW, align: c.headerAlign, color: headerLight ? '#ffffff' : '', z: 3 }))
  if (!contactInSidebar) {
    blocks.push(newBlock('contact', { x: mainX, y: my + nameHeight, w: Math.min(mainW, 95), color: headerLight ? '#ffffff' : '', z: 3 }))
  }
  if (resume.photo && c.photoPosition !== 'hidden') {
    if (photoInSidebar) blocks.push(newBlock('photo', { x: sideX + (sideInnerW - photoSize) / 2, y: my, w: photoSize + 4, h: photoSize + 4 }))
    else blocks.push(newBlock('photo', { x: photoRight ? mainX + mainW - photoSize : mainX, y: my - (band ? 2 : 0), w: photoSize, h: photoSize }))
  }

  // Stack the sections down each column.
  const stack = (keys: SectionKey[], x: number, w: number, startY: number, light: boolean) => {
    let y = startY
    for (const key of keys) {
      const block = key === 'contact' ? newBlock('contact', { x, y, w, z: 3, color: light ? '#ffffff' : '' }) : newSectionBlock(key, { x, y, w })
      if (light) block.color = '#ffffff'
      blocks.push(block)
      y += estimateSectionHeight(key, resume, w) + c.sectionGap * PX_TO_MM
    }
  }
  // With a color band the side column starts underneath it.
  const sidebarStart = band ? headerBottom + 4 : my + (photoInSidebar ? photoSize + 12 : 0)
  stack(main, mainX, mainW, Math.max(headerBottom, my + nameHeight) + 4, false)
  if (two) stack(sidebar, sideX, sideInnerW, sidebarStart, c.sidebarStyle === 'solid' && isDarkColor(c.sidebarColor || accent))

  const bottom = Math.max(0, ...blocks.filter(isContentBlock).map(b => b.y + (b.h || 20)))
  const pages = Math.min(MAX_PAGES, Math.max(1, Math.ceil((bottom + my) / H)))
  const resized = blocks.map(b => (b.type === 'shape' && b.h === H && b.y === 0 && b.w < W ? { ...b, h: pages * H } : b))
  return normalizeCanvas({ pages, background: '', snap: true, blocks: resized })
}

/** Sections that have content but no block on the canvas, so they would silently be missing from the page. */
export function sectionsMissingFromCanvas(resume: ResumeData): SectionKey[] {
  const placed = new Set(resume.canvas.blocks.filter(b => b.type === 'section').map(b => b.section))
  const candidates: SectionKey[] = ['summary', 'experience', 'projects', 'education', 'certifications', 'skills', 'languages', ...resume.extraSections.map(s => `extra:${s.id}` as SectionKey)]
  const hasContent = (key: SectionKey) => {
    switch (key) {
      case 'summary': return Boolean(resume.summary)
      case 'experience': return resume.experiences.length > 0
      case 'projects': return resume.projects.length > 0
      case 'education': return resume.education.length > 0
      case 'certifications': return resume.certifications.length > 0
      case 'skills': return resume.skills.length > 0
      case 'languages': return resume.languages.length > 0
      default: return resume.extraSections.some(s => `extra:${s.id}` === key && s.details.trim())
    }
  }
  return candidates.filter(key => hasContent(key) && !placed.has(key))
}
