import type { FontId, FontKey } from './types'

export type FontCategory = 'Sans-serif' | 'Serif' | 'Display' | 'Monospace'

export type FontEntry = { id: FontKey; label: string; category: FontCategory; family: string }

const SANS = ", 'Helvetica Neue', Arial, sans-serif"
const SERIF = ", Georgia, 'Times New Roman', serif"

/**
 * Every font the resume can use. They are self-hosted from npm (@fontsource, imported in app/layout.tsx), so the
 * preview, the PDF and shared pages look the same on every machine. Both the template designs and the custom
 * layout choose from this one list.
 */
export const FONT_CATALOG: FontEntry[] = [
  { id: 'inter', label: 'Inter', category: 'Sans-serif', family: `Inter${SANS}` },
  { id: 'lato', label: 'Lato', category: 'Sans-serif', family: "Lato, 'Segoe UI', sans-serif" },
  { id: 'roboto', label: 'Roboto', category: 'Sans-serif', family: `Roboto${SANS}` },
  { id: 'opensans', label: 'Open Sans', category: 'Sans-serif', family: `'Open Sans'${SANS}` },
  { id: 'sourcesans', label: 'Source Sans 3', category: 'Sans-serif', family: `'Source Sans 3'${SANS}` },
  { id: 'ibmplexsans', label: 'IBM Plex Sans', category: 'Sans-serif', family: `'IBM Plex Sans'${SANS}` },
  { id: 'dmsans', label: 'DM Sans', category: 'Sans-serif', family: `'DM Sans'${SANS}` },
  { id: 'worksans', label: 'Work Sans', category: 'Sans-serif', family: `'Work Sans'${SANS}` },
  { id: 'nunito', label: 'Nunito', category: 'Sans-serif', family: `Nunito${SANS}` },
  { id: 'montserrat', label: 'Montserrat', category: 'Sans-serif', family: `Montserrat${SANS}` },
  { id: 'poppins', label: 'Poppins', category: 'Sans-serif', family: `Poppins${SANS}` },
  { id: 'raleway', label: 'Raleway', category: 'Sans-serif', family: `Raleway${SANS}` },
  { id: 'spacegrotesk', label: 'Space Grotesk', category: 'Sans-serif', family: `'Space Grotesk'${SANS}` },
  { id: 'merriweather', label: 'Merriweather', category: 'Serif', family: `Merriweather${SERIF}` },
  { id: 'lora', label: 'Lora', category: 'Serif', family: `Lora${SERIF}` },
  { id: 'ptserif', label: 'PT Serif', category: 'Serif', family: `'PT Serif'${SERIF}` },
  { id: 'sourceserif', label: 'Source Serif 4', category: 'Serif', family: `'Source Serif 4'${SERIF}` },
  { id: 'crimson', label: 'Crimson Pro', category: 'Serif', family: `'Crimson Pro'${SERIF}` },
  { id: 'garamond', label: 'EB Garamond', category: 'Serif', family: `'EB Garamond'${SERIF}` },
  { id: 'baskerville', label: 'Libre Baskerville', category: 'Serif', family: `'Libre Baskerville'${SERIF}` },
  { id: 'playfair', label: 'Playfair Display', category: 'Display', family: "'Playfair Display', Georgia, serif" },
  { id: 'mono', label: 'JetBrains Mono', category: 'Monospace', family: "'JetBrains Mono', ui-monospace, Consolas, monospace" }
]

export const FONT_CATEGORIES: FontCategory[] = ['Sans-serif', 'Serif', 'Display', 'Monospace']

/** Resumes saved before the catalog existed use these three short names. */
const LEGACY_FONTS: Record<'sans' | 'serif' | 'humanist', FontKey> = { sans: 'inter', serif: 'merriweather', humanist: 'lato' }

export const isFontKey = (value: unknown): value is FontKey => FONT_CATALOG.some(font => font.id === value)
export const isFontId = (value: unknown): value is FontId => isFontKey(value) || (typeof value === 'string' && value in LEGACY_FONTS)

/** The catalog id for any saved font name, so a legacy "sans" is shown as Inter. */
export const canonicalFont = (id: FontId): FontKey => (id in LEGACY_FONTS ? LEGACY_FONTS[id as keyof typeof LEGACY_FONTS] : (id as FontKey))

/** The CSS font stack for a font id (falls back to Inter). */
export const fontStack = (id: FontId): string => (FONT_CATALOG.find(font => font.id === canonicalFont(id)) ?? FONT_CATALOG[0]).family
