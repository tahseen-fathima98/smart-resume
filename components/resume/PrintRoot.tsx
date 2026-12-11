'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { pageMetrics } from '@/lib/page'
import type { ResumeData } from '@/lib/types'
import ResumeDocument from './ResumeDocument'

/**
 * A full-size, print-only copy of the resume, mounted straight under <body>.
 *
 * It sits off-screen so it is laid out (and can measure its own page count) but never seen.
 * When the browser prints, the print stylesheet hides everything else and shows only this,
 * which is why the PDF can never pick up app chrome, dark-mode colors or scaling from the preview.
 * Printing from the same document (not a hidden iframe) also means every web font is already loaded.
 */
export default function PrintRoot({ resume }: { resume: ResumeData }) {
  const [host, setHost] = useState<HTMLElement | null>(null)

  useEffect(() => setHost(document.body), [])
  if (!host) return null

  return createPortal(
    <div className="print-root" aria-hidden="true" style={{ width: `${pageMetrics(resume.design.pageSize).widthMm}mm` }}>
      {/* Overrides the default @page size so the PDF is the paper size the user chose. */}
      <style>{`@page { size: ${pageMetrics(resume.design.pageSize).css}; margin: 0; }`}</style>
      <ResumeDocument resume={resume} />
    </div>,
    host
  )
}

/** Opens the print dialog with a meaningful default file name. */
export function printResume(fileName: string): void {
  const previousTitle = document.title
  const restore = () => {
    document.title = previousTitle
    window.removeEventListener('afterprint', restore)
  }
  document.title = fileName
  window.addEventListener('afterprint', restore)
  window.print()
}
