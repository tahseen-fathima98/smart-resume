import { FONT_CATALOG, isFontId, type FontCategory } from './fonts'
import type { FontId, SpacingId, TemplateId } from './types'

export type TemplateCategory = 'ATS-optimized' | 'Professional' | 'Modern' | 'Simple' | 'Creative' | 'Custom'
/** 'flexible' means the user decides (the Custom template). */
export type Layout = 'one-column' | 'two-column' | 'flexible'

export type TemplateMeta = {
  id: TemplateId
  title: string
  description: string
  categories: TemplateCategory[]
  layout: Layout
  /** True when the template can show a profile photo. */
  photo: boolean
  /** Roles and industries this style tends to suit. */
  bestFor: string
  /** Accent used until the user picks their own colour. */
  defaultAccent: string
  /** Colour variants shown under the template in the gallery. The first is the default. */
  swatches: string[]
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: 'structured',
    title: 'Structured',
    description: 'An accent name, double-ruled section headings, a photo at the right and a skills grid. Classic ATS structure.',
    categories: ['ATS-optimized', 'Professional'],
    layout: 'one-column',
    photo: true,
    bestFor: 'Corporate, finance, operations, engineering',
    defaultAccent: '#1d4ed8',
    swatches: ['#1d4ed8', '#111827', '#0f766e', '#9f1239', '#6d28d9']
  },
  {
    id: 'airy',
    title: 'Airy',
    description: 'Large light headings in your accent color, company-first jobs and a quiet contact block. Spacious and modern.',
    categories: ['Modern', 'Simple'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Executives, consultants, product and creative leads',
    defaultAccent: '#3b5bdb',
    swatches: ['#3b5bdb', '#0e7490', '#d9480f', '#9c36b5', '#2b8a3e']
  },
  {
    id: 'canvas',
    title: 'Freeform canvas',
    description: 'A design canvas: drag every block anywhere on the page, resize it, add shapes, lines and text, with guides and snapping.',
    categories: ['Custom'],
    layout: 'flexible',
    photo: true,
    bestFor: 'Designers and anyone who wants a one-of-a-kind resume',
    defaultAccent: '#2563eb',
    swatches: ['#2563eb', '#0f172a', '#059669', '#7c3aed', '#be123c']
  },
  {
    id: 'custom',
    title: 'Build your own',
    description: 'Design it yourself: columns, header, fonts, heading style, spacing, and the order and placement of every section.',
    categories: ['Custom'],
    layout: 'flexible',
    photo: true,
    bestFor: 'Anyone who wants full control',
    defaultAccent: '#2563eb',
    swatches: ['#2563eb', '#0f172a', '#059669', '#7c3aed', '#be123c']
  },
  {
    id: 'professional',
    title: 'Classic',
    description: 'Centered serif name, a double rule and dates in a left column. Timeless and easy to scan.',
    categories: ['ATS-optimized', 'Professional'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Finance, law, consulting, healthcare',
    defaultAccent: '#111827',
    swatches: ['#111827', '#1d4ed8', '#0e7490', '#b91c1c', '#b45309']
  },
  {
    id: 'ats',
    title: 'Plain ATS',
    description: 'Plain and single-column with no icons or graphics, color only on headings. Parses cleanly in any applicant tracking system.',
    categories: ['ATS-optimized', 'Simple'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Large employers, government, online applications',
    defaultAccent: '#111827',
    swatches: ['#111827', '#1d4ed8', '#047857', '#7c3aed', '#b91c1c']
  },
  {
    id: 'slate',
    title: 'Slate',
    description: 'A dark full-height sidebar with your photo, contact and skills beside a clean experience column.',
    categories: ['Modern', 'Creative'],
    layout: 'two-column',
    photo: true,
    bestFor: 'Sales, hospitality, design, customer-facing roles',
    defaultAccent: '#1e293b',
    swatches: ['#1e293b', '#0f4c3a', '#1e3a8a', '#581c87', '#7f1d1d']
  },
  {
    id: 'modern',
    title: 'Modern',
    description: 'A full-width color band for your name and photo, then experience beside a slim details column.',
    categories: ['Modern'],
    layout: 'two-column',
    photo: true,
    bestFor: 'Marketing, product, HR, operations',
    defaultAccent: '#059669',
    swatches: ['#059669', '#2563eb', '#7c3aed', '#e11d48', '#0f172a']
  },
  {
    id: 'executive',
    title: 'Executive',
    description: 'A full-width accent bar, uppercase name and a label column. Built for senior roles.',
    categories: ['Professional'],
    layout: 'one-column',
    photo: true,
    bestFor: 'Directors, managers, senior leadership',
    defaultAccent: '#0f172a',
    swatches: ['#0f172a', '#1e3a8a', '#7f1d1d', '#14532d', '#78350f']
  },
  {
    id: 'creative',
    title: 'Creative',
    description: 'A bold banner with soft shapes, a timeline for experience and rounded skill chips.',
    categories: ['Creative'],
    layout: 'one-column',
    photo: true,
    bestFor: 'Design, media, marketing, the arts',
    defaultAccent: '#7c3aed',
    swatches: ['#7c3aed', '#db2777', '#0891b2', '#ea580c', '#16a34a']
  },
  {
    id: 'tech',
    title: 'Tech',
    description: 'Monospace headings, a full-height accent strip and tag skills. Made for engineers.',
    categories: ['Modern'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Software, data, IT, engineering',
    defaultAccent: '#4f46e5',
    swatches: ['#4f46e5', '#0e7490', '#059669', '#db2777', '#111827']
  },
  {
    id: 'minimalist',
    title: 'Minimal',
    description: 'Quiet and content-first: no rules, colored headings, en-dash bullets and plenty of white space.',
    categories: ['Simple', 'ATS-optimized'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Students, interns, career starters',
    defaultAccent: '#374151',
    swatches: ['#374151', '#1d4ed8', '#047857', '#b45309', '#111827']
  },
  {
    id: 'elegant',
    title: 'Elegant',
    description: 'A letter-spaced centered name, headings framed by hairlines and generous white space.',
    categories: ['Professional', 'ATS-optimized'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Law, consulting, academia, senior roles',
    defaultAccent: '#7c5c3b',
    swatches: ['#7c5c3b', '#1e3a8a', '#111827', '#065f46', '#7f1d1d']
  },
  {
    id: 'timeline',
    title: 'Timeline',
    description: 'Experience and education on a vertical accent timeline, with dates above each step.',
    categories: ['Modern'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Career growth stories, product, engineering, marketing',
    defaultAccent: '#0f766e',
    swatches: ['#0f766e', '#4338ca', '#be123c', '#b45309', '#111827']
  },
  {
    id: 'clarity',
    title: 'Clarity',
    description: 'A soft tinted sidebar with photo, contact, skills and education beside a calm main column.',
    categories: ['Modern', 'Professional'],
    layout: 'two-column',
    photo: true,
    bestFor: 'Product, design, healthcare, customer-facing roles',
    defaultAccent: '#2563eb',
    swatches: ['#2563eb', '#0f766e', '#7c3aed', '#c2410c', '#334155']
  },
  {
    id: 'compact',
    title: 'Compact',
    description: 'Dense and tidy for long careers: small type, one-line job headers and education beside skills.',
    categories: ['ATS-optimized', 'Simple'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Experienced professionals with a lot to fit on one page',
    defaultAccent: '#1e40af',
    swatches: ['#1e40af', '#111827', '#047857', '#9f1239', '#6d28d9']
  },
  {
    id: 'signal',
    title: 'Signal',
    description: 'Results first: every number in your bullets that shows impact (40%, 2M+, $1.2M) is picked out in your accent color.',
    categories: ['Modern', 'ATS-optimized'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Sales, growth, product, engineering: roles judged on results',
    defaultAccent: '#0f766e',
    swatches: ['#0f766e', '#1e40af', '#be123c', '#7c3aed', '#111827']
  },
  {
    id: 'ledger',
    title: 'Ledger',
    description: 'Swiss and typographic: an oversized name, a labelled contact grid, numbered sections and a column for dates.',
    categories: ['Modern', 'Professional'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Architecture, finance, engineering, design-minded roles',
    defaultAccent: '#dc2626',
    swatches: ['#dc2626', '#1d4ed8', '#111827', '#ca8a04', '#047857']
  },
  {
    id: 'monograph',
    title: 'Monograph',
    description: 'Editorial and calm: a monogram tile, section labels in a left margin column and hairlines between sections.',
    categories: ['Professional', 'ATS-optimized'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Consulting, research, publishing, senior roles',
    defaultAccent: '#334155',
    swatches: ['#334155', '#7c2d12', '#1e3a8a', '#14532d', '#6b21a8']
  },
  {
    id: 'meridian',
    title: 'Meridian',
    description: 'Your name, title and profile as an introduction, then experience beside soft card panels with contact, skills and education.',
    categories: ['Modern', 'Professional'],
    layout: 'two-column',
    photo: true,
    bestFor: 'Product, operations, healthcare, client-facing roles',
    defaultAccent: '#4338ca',
    swatches: ['#4338ca', '#0e7490', '#b45309', '#be123c', '#334155']
  },
  {
    id: 'atelier',
    title: 'Atelier',
    description: 'Refined and expressive: first name bold over last name light, a slim accent edge and large light headings.',
    categories: ['Creative'],
    layout: 'one-column',
    photo: false,
    bestFor: 'Design, brand, media, architecture, the arts',
    defaultAccent: '#c2410c',
    swatches: ['#c2410c', '#7c3aed', '#0f766e', '#be185d', '#1e293b']
  }
]

export const DEFAULT_TEMPLATE: TemplateId = 'professional'

// ---------------------------------------------------------------------------
// Gallery filters
// ---------------------------------------------------------------------------

export const CATEGORY_FILTERS = ['All', 'ATS-optimized', 'Professional', 'Modern', 'Simple', 'Creative', 'Custom'] as const
export const LAYOUT_FILTERS = [
  { id: 'any', label: 'Any layout' },
  { id: 'one-column', label: 'One column' },
  { id: 'two-column', label: 'Two columns' },
  { id: 'photo', label: 'With photo' }
] as const

export type CategoryFilter = (typeof CATEGORY_FILTERS)[number]
export type LayoutFilter = (typeof LAYOUT_FILTERS)[number]['id']

export function filterTemplates(category: CategoryFilter, layout: LayoutFilter): TemplateMeta[] {
  return TEMPLATES.filter(template => {
    if (category !== 'All' && !template.categories.includes(category)) return false
    if (layout === 'photo') return template.photo
    if (layout !== 'any') return template.layout === layout || template.layout === 'flexible'
    return true
  })
}

// ---------------------------------------------------------------------------
// Design options
// ---------------------------------------------------------------------------

export const ACCENT_PRESETS = ['#111827', '#334155', '#1e40af', '#2563eb', '#0e7490', '#0f766e', '#047857', '#4d7c0f', '#b45309', '#c2410c', '#be123c', '#7c3aed']

/** The fonts offered in the Design step: the whole catalog (see lib/fonts.ts). */
export const FONTS: Array<{ id: FontId; label: string; sample: string; category: FontCategory }> = FONT_CATALOG.map(font => ({
  id: font.id,
  label: font.label,
  sample: font.family,
  category: font.category
}))

/** Scale applied to type and spacing together, so a long resume can be fitted onto fewer pages. */
export const SPACING: Array<{ id: SpacingId; label: string; scale: number }> = [
  { id: 'compact', label: 'Compact', scale: 0.92 },
  { id: 'standard', label: 'Standard', scale: 1 },
  { id: 'spacious', label: 'Spacious', scale: 1.07 }
]

export const isTemplateId = (value: unknown): value is TemplateId => TEMPLATES.some(t => t.id === value)
export { isFontId }
export const isSpacingId = (value: unknown): value is SpacingId => SPACING.some(s => s.id === value)

export function getTemplate(id: TemplateId): TemplateMeta {
  return TEMPLATES.find(t => t.id === id) ?? TEMPLATES[0]
}
