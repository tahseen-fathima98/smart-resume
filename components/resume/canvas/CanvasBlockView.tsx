import { fontFamily, isDarkColor } from '@/lib/customLayout'
import { getTemplate } from '@/lib/templates'
import type { CanvasBlock, ResumeData } from '@/lib/types'
import { renderSection } from '../custom/sections'
import { ContactStack, displayName, displayTitle } from '../parts'

/** Attribute the editor uses to find each block's rendered element and measure it. */
export const BLOCK_ID_ATTR = 'data-block-id'

const PHOTO_RADIUS = { circle: '50%', rounded: '16%', square: '2px' } as const

/**
 * Draws one canvas block at its position. The preview, the PDF and the editor all use this, so what
 * you design is exactly what is printed.
 */
export default function CanvasBlockView({ block, resume }: { block: CanvasBlock; resume: ResumeData }) {
  const c = resume.custom
  const accent = resume.design.accent || getTemplate('canvas').defaultAccent

  const frame: React.CSSProperties = {
    position: 'absolute',
    left: `${block.x}mm`,
    top: `${block.y}mm`,
    width: `${block.w}mm`,
    height: block.h > 0 ? `${block.h}mm` : undefined,
    zIndex: block.z,
    boxSizing: 'border-box'
  }

  if (block.type === 'shape') {
    return <div {...{ [BLOCK_ID_ATTR]: block.id }} style={{ ...frame, background: block.background || '#e2e8f0', borderRadius: block.radius, opacity: block.opacity }} />
  }

  if (block.type === 'line') {
    return <div {...{ [BLOCK_ID_ATTR]: block.id }} style={{ ...frame, height: `${block.h || 0.6}mm`, background: block.color || accent, borderRadius: block.radius, opacity: block.opacity }} />
  }

  if (block.type === 'photo') {
    if (!resume.photo) return null
    return (
      <div {...{ [BLOCK_ID_ATTR]: block.id }} style={{ ...frame, opacity: block.opacity }}>
        {/* A small data URL, so a plain img keeps the photo inline in the printed PDF. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={resume.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: PHOTO_RADIUS[c.photoShape] }} />
      </div>
    )
  }

  // Content blocks: text styled by the user's typography, on an optional background.
  const light = block.background ? isDarkColor(block.background) : Boolean(block.color) && !isDarkColor(block.color)
  const content: React.CSSProperties = {
    ...frame,
    padding: `${block.padding}mm`,
    background: block.background || undefined,
    borderRadius: block.radius,
    opacity: block.opacity,
    textAlign: block.align,
    color: block.color || undefined,
    fontSize: c.bodySize * block.scale
  }

  const alignClass = block.align === 'center' ? '[&_li]:justify-center' : block.align === 'right' ? '[&_li]:justify-end' : ''

  switch (block.type) {
    case 'name': {
      const serif = c.headingFont === 'playfair' || c.headingFont === 'merriweather'
      return (
        <div {...{ [BLOCK_ID_ATTR]: block.id }} style={content}>
          <h1
            style={{
              fontFamily: fontFamily(c.headingFont),
              fontSize: c.nameSize * block.scale,
              fontWeight: serif ? 700 : 800,
              lineHeight: 1.05,
              letterSpacing: c.nameCase === 'upper' ? '0.08em' : '-0.01em',
              textTransform: c.nameCase === 'upper' ? 'uppercase' : 'none',
              color: block.color || '#111827'
            }}
          >
            {displayName(resume)}
          </h1>
          <p style={{ marginTop: '0.5em', fontSize: '1.15em', fontWeight: 500, color: block.color ? undefined : 'var(--r-accent)', opacity: block.color ? 0.9 : 1 }}>{displayTitle(resume)}</p>
        </div>
      )
    }
    case 'contact':
      return (
        <div {...{ [BLOCK_ID_ATTR]: block.id }} style={{ ...content, color: block.color || '#4b5563', fontSize: c.bodySize * block.scale * 0.92 }} className={alignClass}>
          <ContactStack contact={resume.contact} icons={c.contactIcons} iconClassName="opacity-80" />
        </div>
      )
    case 'text':
      return (
        <div {...{ [BLOCK_ID_ATTR]: block.id }} style={{ ...content, color: block.color || c.textColor || '#374151', whiteSpace: 'pre-wrap' }}>
          {block.text}
        </div>
      )
    default:
      return (
        <div {...{ [BLOCK_ID_ATTR]: block.id }} style={content}>
          {block.section && renderSection(block.section, resume, { c, region: { light, narrow: block.w < 78, scale: block.scale } })}
        </div>
      )
  }
}
