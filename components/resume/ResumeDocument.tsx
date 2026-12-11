'use client'
import { forwardRef, useLayoutEffect, useRef, useState } from 'react'
import { fontStack } from '@/lib/fonts'
import { pageMetrics, pagesFor } from '@/lib/page'
import { getTemplate, SPACING } from '@/lib/templates'
import type { ResumeData, TemplateId } from '@/lib/types'
import AiryTemplate from './templates/AiryTemplate'
import AtsTemplate from './templates/AtsTemplate'
import ClassicTemplate from './templates/ClassicTemplate'
import CanvasTemplate from './templates/CanvasTemplate'
import CreativeTemplate from './templates/CreativeTemplate'
import CustomTemplate from './templates/CustomTemplate'
import ExecutiveTemplate from './templates/ExecutiveTemplate'
import MinimalTemplate from './templates/MinimalTemplate'
import ModernTemplate from './templates/ModernTemplate'
import SlateTemplate from './templates/SlateTemplate'
import StructuredTemplate from './templates/StructuredTemplate'
import TechTemplate from './templates/TechTemplate'
import ElegantTemplate from './templates/ElegantTemplate'
import TimelineTemplate from './templates/TimelineTemplate'
import ClarityTemplate from './templates/ClarityTemplate'
import CompactTemplate from './templates/CompactTemplate'
import MonographTemplate from './templates/MonographTemplate'
import LedgerTemplate from './templates/LedgerTemplate'
import SignalTemplate from './templates/SignalTemplate'
import MeridianTemplate from './templates/MeridianTemplate'
import AtelierTemplate from './templates/AtelierTemplate'
import type { TemplateProps } from './parts'

const TEMPLATE_COMPONENTS: Record<TemplateId, (props: TemplateProps) => JSX.Element> = {
  professional: ClassicTemplate,
  ats: AtsTemplate,
  modern: ModernTemplate,
  slate: SlateTemplate,
  executive: ExecutiveTemplate,
  minimalist: MinimalTemplate,
  creative: CreativeTemplate,
  tech: TechTemplate,
  custom: CustomTemplate,
  canvas: CanvasTemplate,
  structured: StructuredTemplate,
  airy: AiryTemplate,
  elegant: ElegantTemplate,
  timeline: TimelineTemplate,
  clarity: ClarityTemplate,
  compact: CompactTemplate,
  monograph: MonographTemplate,
  ledger: LedgerTemplate,
  signal: SignalTemplate,
  meridian: MeridianTemplate,
  atelier: AtelierTemplate
}

/**
 * The resume itself, laid out on fixed A4-wide pages. This exact component is what is shown
 * (scaled) on screen and what is printed, so the two can never drift apart.
 *
 * Templates are full-bleed: they paint their own backdrops (sidebars, bands) to the page edge.
 * The page is padded out to a whole number of sheets so those backdrops reach the bottom of
 * the last page too. Layout is deliberately not responsive.
 */
const ResumeDocument = forwardRef<HTMLDivElement, { resume: ResumeData }>(function ResumeDocument({ resume }, ref) {
  const Template = TEMPLATE_COMPONENTS[resume.template] ?? ClassicTemplate
  const accent = resume.design.accent || getTemplate(resume.template).defaultAccent
  const scale = (SPACING.find(option => option.id === resume.design.spacing)?.scale ?? 1) * ((resume.design.textSize ?? 100) / 100)

  const page = pageMetrics(resume.design.pageSize)
  const contentRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)

  useLayoutEffect(() => {
    const content = contentRef.current
    if (!content) return
    const measure = () => setPages(pagesFor(content.getBoundingClientRect().height, resume.design.pageSize))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(content)
    return () => observer.disconnect()
  }, [resume.design.pageSize])

  return (
    <div
      ref={ref}
      className="resume-page"
      data-template={resume.template}
      data-font={resume.design.font}
      style={{ '--r-accent': accent, fontFamily: fontStack(resume.design.font), width: `${page.widthMm}mm`, minHeight: `${pages * page.heightMm}mm` } as React.CSSProperties}
    >
      {/* Zoom scales type and spacing together while the page itself keeps its A4 size. */}
      {/* The canvas is positioned in millimetres, so it must never be zoomed. */}
      <div ref={contentRef} style={scale === 1 || resume.template === 'canvas' ? undefined : { zoom: scale }}>
        <Template resume={resume} />
      </div>
    </div>
  )
})

export default ResumeDocument
