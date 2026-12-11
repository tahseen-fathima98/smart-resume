import { FONT_CATALOG, fontStack } from './fonts'
import type { CustomLayout, ExtraSection, FontKey, ResumeData, SectionKey } from './types'

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export const FONT_OPTIONS = FONT_CATALOG

export const fontFamily = (key: FontKey) => fontStack(key)

/** Ranges for every numeric setting. Values outside them are clamped when a design is loaded. */
export const LIMITS = {
  sidebarWidth: { min: 24, max: 50, step: 1 },
  margin: { min: 8, max: 28, step: 1 },
  marginY: { min: 8, max: 30, step: 1 },
  columnGap: { min: 4, max: 24, step: 1 },
  sectionGap: { min: 10, max: 44, step: 1 },
  itemGap: { min: 4, max: 30, step: 1 },
  nameSize: { min: 22, max: 48, step: 1 },
  photoSize: { min: 56, max: 150, step: 2 },
  headingSize: { min: 9, max: 18, step: 0.5 },
  bodySize: { min: 11, max: 15, step: 0.25 },
  lineHeight: { min: 1.25, max: 1.85, step: 0.05 }
} as const

export const BASE_SECTIONS = ['summary', 'experience', 'projects', 'education', 'certifications', 'skills', 'languages'] as const

export const SECTION_LABELS: Record<(typeof BASE_SECTIONS)[number] | 'contact', string> = {
  summary: 'Profile',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  skills: 'Skills',
  languages: 'Languages',
  contact: 'Contact details'
}

/**
 * The section names applicant tracking systems recognise. Word and plain-text exports always use these,
 * whatever the user renamed a section to on the designed resume.
 */
export const STANDARD_TITLES = {
  summary: 'Summary',
  experience: 'Work Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  skills: 'Skills',
  languages: 'Languages'
} as const

export const MAX_TITLE_LENGTH = 40

export const isExtraKey = (key: SectionKey): key is `extra:${string}` => key.startsWith('extra:')

/** The built-in or user-defined name of a section, before any renaming. */
export function defaultSectionLabel(key: SectionKey, extras: ExtraSection[]): string {
  if (isExtraKey(key)) return extras.find(extra => `extra:${extra.id}` === key)?.title || 'Custom section'
  return SECTION_LABELS[key]
}

/** What the section is called on the resume: the user's rename if there is one. */
export function sectionTitle(resume: ResumeData, key: SectionKey): string {
  return resume.custom.titles[key]?.trim() || defaultSectionLabel(key, resume.extraSections)
}

// ---------------------------------------------------------------------------
// Defaults and presets
// ---------------------------------------------------------------------------

export function defaultCustom(): CustomLayout {
  return {
    columns: 'one',
    sidebarWidth: 31,
    sidebarStyle: 'tint',
    margin: 16,
    marginY: 14,
    columnGap: 10,
    sectionGap: 22,
    itemGap: 13,
    header: 'stacked',
    headerAlign: 'left',
    nameSize: 34,
    nameCase: 'normal',
    photoPosition: 'auto',
    photoSize: 88,
    photoShape: 'circle',
    contactIcons: true,
    headingStyle: 'underline',
    headingCase: 'upper',
    headingAlign: 'left',
    headingSize: 10.5,
    headingFont: 'inter',
    bodyFont: 'inter',
    bodySize: 13,
    lineHeight: 1.5,
    textAlign: 'left',
    dateStyle: 'right',
    bullet: 'disc',
    skillsStyle: 'chips',
    sidebarColor: '',
    bandColor: '',
    headingColor: '',
    textColor: '',
    titles: {},
    main: ['summary', 'experience', 'projects', 'education', 'certifications', 'skills', 'languages'],
    sidebar: [],
    hidden: []
  }
}

export type CustomPreset = { id: string; label: string; description: string; layout: Partial<CustomLayout> }

/** Starting points for the customizer. Each one only overrides what makes it distinctive. */
export const CUSTOM_PRESETS: CustomPreset[] = [
  { id: 'clean', label: 'Clean', description: 'One column, left header, underlined headings', layout: {} },
  {
    id: 'elegant',
    label: 'Elegant',
    description: 'Centered serif header with quiet rules',
    layout: {
      headerAlign: 'center',
      headingFont: 'playfair',
      bodyFont: 'merriweather',
      bodySize: 12.5,
      headingStyle: 'rule',
      headingSize: 10.5,
      skillsStyle: 'inline',
      contactIcons: false,
      nameSize: 36
    }
  },
  {
    id: 'sidebar',
    label: 'Sidebar',
    description: 'Dark sidebar for contact, skills and education',
    layout: {
      columns: 'left',
      sidebarStyle: 'solid',
      headingStyle: 'bar',
      skillsStyle: 'list',
      main: ['summary', 'experience', 'projects'],
      sidebar: ['contact', 'skills', 'education', 'certifications', 'languages'],
      margin: 12
    }
  },
  {
    id: 'banner',
    label: 'Banner',
    description: 'Color band header with a slim side column',
    layout: {
      columns: 'right',
      header: 'band',
      sidebarStyle: 'none',
      headingStyle: 'plain',
      skillsStyle: 'list',
      main: ['summary', 'experience', 'projects'],
      sidebar: ['skills', 'education', 'certifications', 'languages'],
      sidebarWidth: 29
    }
  },
  {
    id: 'compact',
    label: 'Compact',
    description: 'Dense and ATS-safe, for long careers',
    layout: {
      header: 'split',
      headingStyle: 'underline',
      bodySize: 12,
      lineHeight: 1.4,
      sectionGap: 16,
      itemGap: 9,
      margin: 13,
      marginY: 12,
      skillsStyle: 'inline',
      contactIcons: false
    }
  }
]

export function applyPreset(preset: CustomPreset): CustomLayout {
  return normalizeCustom({ ...defaultCustom(), ...preset.layout })
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback

const clamp = (value: unknown, limit: { min: number; max: number }, fallback: number) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : fallback
  return Math.min(limit.max, Math.max(limit.min, n))
}

const hexColor = (value: unknown) => (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : '')

export const isSectionKey = (key: unknown): key is SectionKey =>
  typeof key === 'string' && (key === 'contact' || (BASE_SECTIONS as readonly string[]).includes(key) || (key.startsWith('extra:') && key.length < 90))

const sectionKeys = (value: unknown): SectionKey[] => (Array.isArray(value) ? Array.from(new Set(value.filter(isSectionKey))) : [])

function titlesOf(value: unknown): CustomLayout['titles'] {
  if (!value || typeof value !== 'object') return {}
  const titles: CustomLayout['titles'] = {}
  for (const [key, title] of Object.entries(value as Record<string, unknown>).slice(0, 30)) {
    if (isSectionKey(key) && typeof title === 'string' && title.trim()) titles[key] = title.slice(0, MAX_TITLE_LENGTH)
  }
  return titles
}

/**
 * Coerces untrusted input into a layout that is always valid: unknown values fall back to the
 * defaults, numbers are clamped, and every section sits in exactly one of main, sidebar or hidden.
 */
export function normalizeCustom(input: unknown): CustomLayout {
  const raw = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}
  const d = defaultCustom()

  // Earlier versions stored header: 'left' | 'center' and had no separate alignment.
  const legacyCenter = raw.header === 'center'
  const header = pick(raw.header === 'left' || raw.header === 'center' ? 'stacked' : raw.header, ['stacked', 'split', 'band'], d.header)

  const layout: CustomLayout = {
    columns: pick(raw.columns, ['one', 'left', 'right'], d.columns),
    sidebarWidth: clamp(raw.sidebarWidth, LIMITS.sidebarWidth, d.sidebarWidth),
    sidebarStyle: pick(raw.sidebarStyle, ['none', 'tint', 'solid'], d.sidebarStyle),
    margin: clamp(raw.margin, LIMITS.margin, d.margin),
    marginY: clamp(raw.marginY, LIMITS.marginY, d.marginY),
    columnGap: clamp(raw.columnGap, LIMITS.columnGap, d.columnGap),
    sectionGap: clamp(raw.sectionGap, LIMITS.sectionGap, d.sectionGap),
    itemGap: clamp(raw.itemGap, LIMITS.itemGap, d.itemGap),
    header,
    headerAlign: pick(raw.headerAlign, ['left', 'center', 'right'], legacyCenter ? 'center' : d.headerAlign),
    nameSize: clamp(raw.nameSize, LIMITS.nameSize, d.nameSize),
    nameCase: pick(raw.nameCase, ['normal', 'upper'], d.nameCase),
    photoPosition: pick(raw.photoPosition, ['auto', 'hidden', 'left', 'right', 'above'], d.photoPosition),
    photoSize: clamp(raw.photoSize, LIMITS.photoSize, d.photoSize),
    photoShape: pick(raw.photoShape, ['circle', 'rounded', 'square'], d.photoShape),
    contactIcons: typeof raw.contactIcons === 'boolean' ? raw.contactIcons : d.contactIcons,
    headingStyle: pick(raw.headingStyle, ['underline', 'rule', 'bar', 'plain', 'dots', 'double', 'light'], d.headingStyle),
    headingCase: pick(raw.headingCase, ['upper', 'title'], d.headingCase),
    headingAlign: pick(raw.headingAlign, ['left', 'center', 'right'], d.headingAlign),
    headingSize: clamp(raw.headingSize, LIMITS.headingSize, d.headingSize),
    headingFont: pick(raw.headingFont, FONT_OPTIONS.map(f => f.id), d.headingFont),
    bodyFont: pick(raw.bodyFont, FONT_OPTIONS.map(f => f.id), d.bodyFont),
    bodySize: clamp(raw.bodySize, LIMITS.bodySize, d.bodySize),
    lineHeight: clamp(raw.lineHeight, LIMITS.lineHeight, d.lineHeight),
    textAlign: pick(raw.textAlign, ['left', 'justify'], d.textAlign),
    dateStyle: pick(raw.dateStyle, ['right', 'left', 'below'], d.dateStyle),
    bullet: pick(raw.bullet, ['disc', 'dash', 'arrow', 'none'], d.bullet),
    skillsStyle: pick(raw.skillsStyle, ['chips', 'list', 'inline', 'columns', 'bars'], d.skillsStyle),
    sidebarColor: hexColor(raw.sidebarColor),
    bandColor: hexColor(raw.bandColor),
    headingColor: hexColor(raw.headingColor),
    textColor: hexColor(raw.textColor),
    titles: titlesOf(raw.titles),
    main: sectionKeys(raw.main),
    sidebar: sectionKeys(raw.sidebar),
    hidden: sectionKeys(raw.hidden)
  }

  // A section can only live in one place. The first list that claims it wins: hidden, then sidebar, then main.
  const seen = new Set<SectionKey>()
  const claim = (keys: SectionKey[]) => keys.filter(key => !seen.has(key) && seen.add(key))
  layout.hidden = claim(layout.hidden)
  layout.sidebar = claim(layout.sidebar)
  layout.main = claim(layout.main)

  // Sections never mentioned (including a brand-new design) go to the end of the main column.
  const missing = BASE_SECTIONS.filter(key => !seen.has(key))
  layout.main = [...layout.main, ...missing]

  // The sidebar list is kept even in one-column layouts, so switching back restores it;
  // resolveSections() folds it into the main column while it is unused.
  // 'contact' is a sidebar-only placement; in the main column it would duplicate the header.
  layout.main = layout.main.filter(key => key !== 'contact')

  return layout
}

// ---------------------------------------------------------------------------
// Resolving what to render
// ---------------------------------------------------------------------------

export type ResolvedSections = { main: SectionKey[]; sidebar: SectionKey[]; contactInSidebar: boolean }

/**
 * Turns a layout plus the resume's own content into the exact sections to draw: user-defined sections
 * that appeared after the layout was saved are added, deleted ones are dropped, and one-column
 * layouts fold the sidebar back into the main column.
 */
export function resolveSections(resume: ResumeData): ResolvedSections {
  const { custom, extraSections } = resume
  const extraKeys = extraSections.map(extra => `extra:${extra.id}` as SectionKey)
  const exists = (key: SectionKey) => !isExtraKey(key) || extraKeys.includes(key)

  const placed = new Set<SectionKey>([...custom.main, ...custom.sidebar, ...custom.hidden])
  const newcomers = extraKeys.filter(key => !placed.has(key))

  const main = [...custom.main, ...newcomers].filter(exists)
  const sidebar = custom.sidebar.filter(exists)
  const hidden = new Set(custom.hidden)

  if (custom.columns === 'one') {
    return { main: [...main, ...sidebar.filter(key => key !== 'contact')].filter(key => !hidden.has(key)), sidebar: [], contactInSidebar: false }
  }
  return {
    main: main.filter(key => !hidden.has(key)),
    sidebar: sidebar.filter(key => !hidden.has(key)),
    contactInSidebar: sidebar.includes('contact') && !hidden.has('contact')
  }
}

/** Every section the user can place, in a stable order, with where it currently lives. */
export type SectionPlacement = { key: SectionKey; where: 'main' | 'sidebar' | 'hidden' }

export function listPlacements(resume: ResumeData): SectionPlacement[] {
  const { custom, extraSections } = resume
  const extraKeys = extraSections.map(extra => `extra:${extra.id}` as SectionKey)
  const known = new Set<SectionKey>([...BASE_SECTIONS, ...extraKeys, ...(custom.columns === 'one' ? [] : (['contact'] as SectionKey[]))])
  const placed = new Set<SectionKey>([...custom.main, ...custom.sidebar, ...custom.hidden])

  const out: SectionPlacement[] = []
  const push = (keys: SectionKey[], where: SectionPlacement['where']) =>
    keys.filter(key => known.has(key)).forEach(key => out.push({ key, where: custom.columns === 'one' && where === 'sidebar' ? 'main' : where }))

  push(custom.main, 'main')
  push(custom.sidebar, 'sidebar')
  push(extraKeys.filter(key => !placed.has(key)), 'main')
  push(custom.hidden, 'hidden')
  return out
}

/**
 * The layout with its three lists made to match exactly what is on screen (newly added custom sections
 * included), so a position in a visible list is also a position in the stored list.
 */
export function settleLayout(resume: ResumeData): CustomLayout {
  const placements = listPlacements(resume)
  const keysIn = (where: SectionPlacement['where']) => placements.filter(p => p.where === where).map(p => p.key)
  return { ...resume.custom, main: keysIn('main'), sidebar: keysIn('sidebar'), hidden: keysIn('hidden') }
}

/** Moves a section into a list at a position (end by default), returning a new layout. */
export function moveSection(layout: CustomLayout, key: SectionKey, target: 'main' | 'sidebar' | 'hidden', index?: number): CustomLayout {
  const strip = (keys: SectionKey[]) => keys.filter(k => k !== key)
  const next = { main: strip(layout.main), sidebar: strip(layout.sidebar), hidden: strip(layout.hidden) }
  const list = next[target]
  list.splice(index === undefined ? list.length : Math.max(0, Math.min(index, list.length)), 0, key)
  return { ...layout, ...next }
}

/** Moves a section up (-1) or down (+1) within the list it is already in. */
export function shiftSection(layout: CustomLayout, key: SectionKey, delta: -1 | 1): CustomLayout {
  const lists: Record<'main' | 'sidebar' | 'hidden', SectionKey[]> = { main: [...layout.main], sidebar: [...layout.sidebar], hidden: [...layout.hidden] }
  // A section that was never placed (a newly added custom section) is first appended to the main column.
  if (!Object.values(lists).some(list => list.includes(key))) lists.main.push(key)

  const where = (['main', 'sidebar', 'hidden'] as const).find(name => lists[name].includes(key))!
  const list = lists[where]
  const from = list.indexOf(key)
  const to = from + delta
  if (to < 0 || to >= list.length) return { ...layout, ...lists }

  ;[list[from], list[to]] = [list[to], list[from]]
  return { ...layout, ...lists }
}

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------

/** True when white text reads better than dark text on this hex color. */
export function isDarkColor(hex: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!match) return true
  const n = parseInt(match[1], 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(channel => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.45
}
