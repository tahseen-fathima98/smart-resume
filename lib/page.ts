import type { PageSizeId } from './types'

/**
 * The resume page model, shared by the on-screen preview and the printed PDF.
 *
 * Pages are laid out 0.5 mm shorter than the paper so that a resume which exactly fills a
 * page never spills a blank page onto the printer.
 */
export const PAGE_SIZES: Record<PageSizeId, { label: string; widthMm: number; heightMm: number; css: string }> = {
  a4: { label: 'A4', widthMm: 210, heightMm: 297, css: 'A4' },
  letter: { label: 'US Letter', widthMm: 215.9, heightMm: 279.4, css: 'Letter' }
}

/** CSS pixels per millimetre at 96 dpi. */
export const PX_PER_MM = 96 / 25.4
const SAFETY_MM = 0.5

export const isPageSize = (value: unknown): value is PageSizeId => typeof value === 'string' && value in PAGE_SIZES

export type PageMetrics = { widthMm: number; heightMm: number; widthPx: number; heightPx: number; css: string }

export function pageMetrics(size: PageSizeId): PageMetrics {
  const { widthMm, heightMm, css } = PAGE_SIZES[size] ?? PAGE_SIZES.a4
  const usableHeight = heightMm - SAFETY_MM
  return { widthMm, heightMm: usableHeight, widthPx: Math.round(widthMm * PX_PER_MM), heightPx: usableHeight * PX_PER_MM, css }
}

export const pagesFor = (contentHeightPx: number, size: PageSizeId) =>
  Math.max(1, Math.ceil((contentHeightPx - 1) / pageMetrics(size).heightPx))
