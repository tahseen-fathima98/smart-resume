import { fontFamily, isDarkColor, resolveSections } from '@/lib/customLayout'
import { getTemplate } from '@/lib/templates'
import type { Align, CustomLayout, ResumeData, SectionKey } from '@/lib/types'
import { renderSection, toneFor, type Region } from '../custom/sections'
import { Avatar, ContactRow, ContactStack, displayName, displayTitle, type TemplateProps } from '../parts'

const FLEX_ALIGN: Record<Align, string> = { left: 'flex-start', center: 'center', right: 'flex-end' }
type PhotoPlace = 'none' | 'left' | 'right' | 'above'

/** Where the photo goes inside the header, given the header style and alignment. */
function headerPhotoPlace(c: CustomLayout): PhotoPlace {
  if (c.photoPosition === 'hidden') return 'none'
  if (c.photoPosition !== 'auto') return c.photoPosition
  if (c.header === 'band') return 'right'
  if (c.header === 'split') return 'left'
  return c.headerAlign === 'center' ? 'above' : c.headerAlign === 'right' ? 'right' : 'left'
}

type HeaderProps = {
  resume: ResumeData
  c: CustomLayout
  /** Light text, for headers drawn on a dark backdrop. */
  light: boolean
  photo: PhotoPlace
  showContact: boolean
}

/** Name, title, photo and contact details, arranged according to the header style and alignment. */
function Header({ resume, c, light, photo, showContact }: HeaderProps) {
  const t = toneFor(light, c)
  const serif = c.headingFont === 'playfair' || c.headingFont === 'merriweather'
  const align = c.headerAlign
  const photoEl = photo === 'none' || !resume.photo ? null : <Avatar src={resume.photo} size={c.photoSize} shape={c.photoShape} className={light ? 'ring-4 ring-white/30' : ''} />

  const name = (
    <h1
      style={{
        fontFamily: fontFamily(c.headingFont),
        fontSize: c.nameSize,
        fontWeight: serif ? 700 : 800,
        lineHeight: 1.05,
        letterSpacing: c.nameCase === 'upper' ? '0.08em' : '-0.01em',
        textTransform: c.nameCase === 'upper' ? 'uppercase' : 'none',
        color: t.strong
      }}
    >
      {displayName(resume)}
    </h1>
  )
  const title = <p style={{ marginTop: '0.5em', fontSize: '1.15em', fontWeight: 500, color: light ? t.body : t.accent }}>{displayTitle(resume)}</p>
  const contactColor = light ? t.body : '#4b5563'

  // Name, title and (for stacked and band headers) contact details, aligned together.
  const identity = (withContact: boolean) => (
    <div className="min-w-0" style={{ textAlign: align }}>
      {name}
      {title}
      {withContact && showContact && (
        <div style={{ marginTop: '0.9em', fontSize: '0.92em', color: contactColor }}>
          <ContactRow contact={resume.contact} icons={c.contactIcons} iconClassName="opacity-80" className={align === 'center' ? 'justify-center' : align === 'right' ? 'justify-end' : ''} />
        </div>
      )}
    </div>
  )

  const arrange = (content: React.ReactNode) => {
    if (photo === 'above') {
      return (
        <div className="flex flex-col gap-3" style={{ alignItems: FLEX_ALIGN[align] }}>
          {photoEl}
          {content}
        </div>
      )
    }
    return (
      <div className="flex items-center gap-5" style={{ justifyContent: align === 'center' && !photoEl ? 'center' : 'space-between' }}>
        {photo === 'left' && photoEl}
        <div className="min-w-0 flex-1">{content}</div>
        {photo === 'right' && photoEl}
      </div>
    )
  }

  if (c.header === 'split') {
    return (
      <div className="flex items-start justify-between gap-8">
        {arrange(identity(false))}
        {showContact && (
          <div style={{ fontSize: '0.92em', color: contactColor }} className="max-w-[44%] shrink-0 text-right [&_li]:justify-end">
            <ContactStack contact={resume.contact} icons={c.contactIcons} iconClassName="opacity-80" />
          </div>
        )}
      </div>
    )
  }

  return arrange(identity(true))
}

/**
 * A template driven entirely by the user's CustomLayout: columns, header, alignment, typography,
 * heading style, colors, spacing, and the order and placement of every section. Like the other
 * templates it is full-bleed and paginates.
 */
export default function CustomTemplate({ resume }: TemplateProps) {
  const c = resume.custom
  const accentHex = resume.design.accent || getTemplate('custom').defaultAccent
  const { main, sidebar, contactInSidebar } = resolveSections(resume)

  const twoColumns = c.columns !== 'one'
  const sideLeft = c.columns === 'left'
  const band = c.header === 'band'

  const bandHex = c.bandColor || accentHex
  const sidebarHex = c.sidebarColor || accentHex
  const sidebarSolid = twoColumns && c.sidebarStyle === 'solid'
  const sidebarLight = sidebarSolid && isDarkColor(sidebarHex)
  const sidebarBackground = sidebarSolid ? sidebarHex : c.sidebarColor ? `color-mix(in srgb, ${c.sidebarColor} 12%, white)` : 'var(--r-soft)'

  const mx = c.margin
  const my = c.marginY
  const gap = c.columnGap

  const headerPhoto = headerPhotoPlace(c)
  // In a two-column layout with an automatic photo, it sits at the top of the sidebar instead of the header.
  const photoInSidebar = twoColumns && !band && c.photoPosition === 'auto' && Boolean(resume.photo)

  const root: React.CSSProperties = {
    fontFamily: fontFamily(c.bodyFont),
    fontSize: c.bodySize,
    lineHeight: c.lineHeight,
    color: c.textColor || '#374151',
    textAlign: c.textAlign
  }
  const sections = (keys: SectionKey[], region: Region) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: c.sectionGap }}>{keys.map(key => renderSection(key, resume, { c, region }))}</div>
  )

  const bandBlock = band && (
    <header style={{ position: 'relative', zIndex: 1, background: c.bandColor || 'var(--r-accent)', padding: `${my}mm ${mx}mm ${my * 0.75}mm`, textAlign: 'left' }}>
      <Header resume={resume} c={c} light={isDarkColor(bandHex)} photo={headerPhoto} showContact={!contactInSidebar} />
    </header>
  )

  if (!twoColumns) {
    return (
      <div style={root}>
        {bandBlock}
        <div className="r-frag" style={{ padding: `${band ? my * 0.8 : my}mm ${mx}mm ${my}mm` }}>
          {!band && (
            <div style={{ marginBottom: c.sectionGap * 1.2, textAlign: 'left' }}>
              <Header resume={resume} c={c} light={false} photo={headerPhoto} showContact />
            </div>
          )}
          {sections(main, { light: false, narrow: false })}
        </div>
      </div>
    )
  }

  const width = c.sidebarWidth
  const backdrop =
    c.sidebarStyle === 'none' ? null : (
      <div style={{ position: 'absolute', top: 0, bottom: 0, [sideLeft ? 'left' : 'right']: 0, width: `${width}%`, background: sidebarBackground }} />
    )

  return (
    <div style={root}>
      {backdrop}
      {bandBlock}

      {/* The main column comes first in the document so text extraction reads it first; the sidebar is placed visually. */}
      <div
        className="r-frag"
        style={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: sideLeft ? `${width}% 1fr` : `1fr ${width}%`,
          padding: `${band ? my * 0.8 : my}mm 0 ${my}mm`
        }}
      >
        <div style={{ padding: sideLeft ? `0 ${mx}mm 0 ${gap / 2}mm` : `0 ${gap / 2}mm 0 ${mx}mm` }}>
          {!band && (
            <div style={{ marginBottom: c.sectionGap * 1.2, textAlign: 'left' }}>
              <Header resume={resume} c={c} light={false} photo={photoInSidebar ? 'none' : headerPhoto} showContact={!contactInSidebar} />
            </div>
          )}
          {sections(main, { light: false, narrow: false })}
        </div>

        <aside
          style={{
            order: sideLeft ? -1 : 0,
            padding: sideLeft ? `0 ${gap / 2}mm 0 ${mx}mm` : `0 ${mx}mm 0 ${gap / 2}mm`,
            color: sidebarSolid ? (sidebarLight ? '#ffffff' : '#111827') : undefined,
            ...(c.sidebarStyle === 'none' ? { [sideLeft ? 'borderRight' : 'borderLeft']: '1px solid #e5e7eb' } : {})
          }}
        >
          {photoInSidebar && (
            <div style={{ marginBottom: c.sectionGap }} className="flex justify-center">
              <Avatar src={resume.photo} size={c.photoSize + 16} shape={c.photoShape} className={sidebarLight ? 'ring-4 ring-white/25' : ''} />
            </div>
          )}
          {sections(sidebar, { light: sidebarLight, narrow: true, tint: c.sidebarStyle === 'tint' })}
        </aside>
      </div>
    </div>
  )
}
