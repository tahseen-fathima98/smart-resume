import { buildCanvasFromCustom } from '@/lib/canvas'
import { fontFamily } from '@/lib/customLayout'
import { pageMetrics } from '@/lib/page'
import type { CanvasBlock } from '@/lib/types'
import CanvasBlockView from '../canvas/CanvasBlockView'
import type { TemplateProps } from '../parts'

/**
 * The freeform canvas: every block sits at the exact millimetre position the user gave it.
 * Blocks are written to the document in reading order (page, then top to bottom, then left to
 * right) so text extraction and applicant tracking systems read the page naturally, while the
 * stacking order is controlled separately by each block's z-index.
 */
export default function CanvasTemplate({ resume }: TemplateProps) {
  const { custom: c } = resume
  // A canvas nobody has designed yet shows a layout built from the current design instead of a blank page.
  const canvas = resume.canvas.blocks.length > 0 ? resume.canvas : buildCanvasFromCustom(resume)
  const page = pageMetrics(resume.design.pageSize)

  const readingOrder = (a: CanvasBlock, b: CanvasBlock) => Math.floor(a.y / page.heightMm) - Math.floor(b.y / page.heightMm) || a.y - b.y || a.x - b.x

  return (
    <div
      style={{
        position: 'relative',
        height: `${canvas.pages * page.heightMm}mm`,
        background: canvas.background || undefined,
        fontFamily: fontFamily(c.bodyFont),
        fontSize: c.bodySize,
        lineHeight: c.lineHeight,
        color: c.textColor || '#374151',
        textAlign: c.textAlign
      }}
    >
      {[...canvas.blocks].sort(readingOrder).map(block => (
        <CanvasBlockView key={block.id} block={block} resume={resume} />
      ))}
    </div>
  )
}
