import { fontFamily, sectionTitle } from '@/lib/customLayout'
import { formatDateRange, toBullets } from '@/lib/resumeData'
import { Inline } from '../inline'
import type { CustomLayout, ResumeData, SectionKey } from '@/lib/types'
import { ContactStack } from '../parts'

/** Where a section is drawn: its colors depend on the backdrop, its layout on the available width. */
export type Region = {
  light: boolean
  narrow: boolean
  /** Drawn on a soft tinted backdrop, where tinted chips would disappear. */
  tint?: boolean
  /** Multiplies heading sizes, for blocks the user has scaled on the canvas. */
  scale?: number
}

type Tone = { strong: string; body: string; muted: string; line: string; accent: string; chipBg: string; chipFg: string }

/**
 * Colors for dark text on a light backdrop, or light text on a dark one. On a light backdrop the
 * user's own text and heading colors apply; on a dark one readable white is always used.
 */
export const toneFor = (light: boolean, c?: Pick<CustomLayout, 'textColor' | 'headingColor'>): Tone =>
  light
    ? { strong: '#ffffff', body: 'rgba(255,255,255,0.92)', muted: 'rgba(255,255,255,0.72)', line: 'rgba(255,255,255,0.3)', accent: '#ffffff', chipBg: 'rgba(255,255,255,0.16)', chipFg: '#ffffff' }
    : {
        strong: c?.textColor || '#111827',
        body: c?.textColor || '#374151',
        muted: '#6b7280',
        line: '#d1d5db',
        accent: c?.headingColor || 'var(--r-accent)',
        chipBg: 'var(--r-soft)',
        chipFg: 'var(--r-strong)'
      }

type Ctx = { c: CustomLayout; region: Region }

const FLEX_ALIGN = { left: 'flex-start', center: 'center', right: 'flex-end' } as const

// ---------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------

export function Heading({ title, c, region }: { title: string; c: CustomLayout; region: Region }) {
  const t = toneFor(region.light, c)
  const upper = c.headingCase === 'upper'
  const text: React.CSSProperties = {
    fontFamily: fontFamily(c.headingFont),
    fontWeight: 700,
    textTransform: upper ? 'uppercase' : 'none',
    letterSpacing: upper ? '0.16em' : '0',
    fontSize: (upper ? c.headingSize : c.headingSize * 1.3) * (region.scale ?? 1),
    lineHeight: 1.2,
    textAlign: c.headingAlign
  }
  const lineBefore = c.headingAlign !== 'left'
  const lineAfter = c.headingAlign !== 'right'
  const line = <span style={{ flex: 1, height: 1, background: t.line }} />

  switch (c.headingStyle) {
    case 'rule':
      return (
        <h2 style={{ ...text, color: t.accent, display: 'flex', alignItems: 'center', gap: '0.8em', marginBottom: '0.8em' }}>
          {lineBefore && line}
          <span>{title}</span>
          {lineAfter && line}
        </h2>
      )
    case 'bar':
      return <h2 style={{ ...text, color: t.strong, borderLeft: `3px solid ${t.accent}`, paddingLeft: '0.6em', marginBottom: '0.8em' }}>{title}</h2>
    case 'plain':
      return <h2 style={{ ...text, color: t.accent, marginBottom: '0.7em' }}>{title}</h2>
    case 'double':
      return (
        <h2 style={{ ...text, color: t.accent, borderTop: `1px solid ${t.accent}`, borderBottom: `1px solid ${t.accent}`, padding: '0.4em 0', marginBottom: '0.9em' }}>{title}</h2>
      )
    case 'light':
      return (
        <h2 style={{ ...text, fontWeight: 400, textTransform: 'none', letterSpacing: '-0.01em', fontSize: c.headingSize * 2.1 * (region.scale ?? 1), color: t.accent, marginBottom: '0.5em' }}>{title}</h2>
      )
    case 'dots':
      return (
        <h2 style={{ ...text, color: t.strong, display: 'flex', alignItems: 'center', justifyContent: FLEX_ALIGN[c.headingAlign], gap: '0.6em', marginBottom: '0.8em' }}>
          <span style={{ width: '0.7em', height: '0.7em', borderRadius: 3, background: t.accent, flexShrink: 0 }} />
          {title}
        </h2>
      )
    default:
      return <h2 style={{ ...text, color: t.accent, borderBottom: `1px solid ${t.line}`, paddingBottom: '0.35em', marginBottom: '0.8em' }}>{title}</h2>
  }
}

const MARKERS = { disc: '•', dash: '–', arrow: '›' } as const

export function Bullets({ text, c, region }: { text: string; c: CustomLayout; region: Region }) {
  const lines = toBullets(text)
  if (lines.length === 0) return null
  const t = toneFor(region.light, c)
  const marker = c.bullet === 'none' ? null : MARKERS[c.bullet]

  return (
    <ul style={{ marginTop: '0.35em', color: t.body }}>
      {lines.map((line, i) => (
        <li key={i} style={{ position: 'relative', paddingLeft: marker ? '1.1em' : 0, marginTop: i === 0 ? 0 : '0.2em' }}>
          {marker && <span style={{ position: 'absolute', left: 0, color: t.accent, fontWeight: 700 }}>{marker}</span>}
          <Inline text={line} />
        </li>
      ))}
    </ul>
  )
}

/** A dated entry laid out according to the chosen date style. */
function Entry({ title, sub, meta, c, region, children }: { title: string; sub?: string; meta?: string; children?: React.ReactNode } & Ctx) {
  const t = toneFor(region.light, c)
  const titleEl = <h3 style={{ fontWeight: 600, color: t.strong, fontSize: '1.04em', lineHeight: 1.3 }}>{title}</h3>
  const subEl = sub ? <p style={{ color: t.muted }}>{sub}</p> : null
  const metaStyle: React.CSSProperties = { color: t.muted, fontSize: '0.88em', fontVariantNumeric: 'tabular-nums' }

  // Narrow columns have no room beside the title, so dates always stack underneath there.
  const style = region.narrow ? 'below' : c.dateStyle

  if (style === 'left') {
    return (
      <div style={{ breakInside: 'avoid', display: 'grid', gridTemplateColumns: '27% 1fr', columnGap: '1em' }}>
        <p style={{ ...metaStyle, paddingTop: '0.2em' }}>{meta && formatDateRange(meta)}</p>
        <div>
          {titleEl}
          {subEl}
          {children}
        </div>
      </div>
    )
  }
  if (style === 'below') {
    return (
      <div style={{ breakInside: 'avoid' }}>
        {titleEl}
        {subEl}
        {meta && <p style={metaStyle}>{formatDateRange(meta)}</p>}
        {children}
      </div>
    )
  }
  return (
    <div style={{ breakInside: 'avoid' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '1em' }}>
        {titleEl}
        {meta && <span style={{ ...metaStyle, flexShrink: 0 }}>{formatDateRange(meta)}</span>}
      </div>
      {subEl}
      {children}
    </div>
  )
}

function Skills({ resume, c, region }: { resume: ResumeData } & Ctx) {
  const t = toneFor(region.light, c)
  const names = resume.skills.map(skill => skill.name)

  switch (c.skillsStyle) {
    case 'bars':
      return (
        <ul style={{ display: 'grid', rowGap: '0.7em' }}>
          {resume.skills.map(skill => (
            <li key={skill.id} style={{ color: t.body }}>
              {skill.name}
              {skill.level > 0 && (
                <div style={{ marginTop: '0.3em', height: 3, borderRadius: 2, background: region.light ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.1)' }}>
                  <div style={{ width: `${skill.level * 20}%`, height: '100%', borderRadius: 2, background: t.accent }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )
    case 'inline':
      return <p style={{ color: t.body, lineHeight: 1.7 }}>{names.join('  •  ')}</p>
    case 'list':
      return (
        <ul style={{ display: 'grid', rowGap: '0.35em' }}>
          {names.map(name => (
            <li key={name} style={{ display: 'flex', alignItems: 'center', gap: '0.6em', color: t.body }}>
              <span style={{ width: '0.4em', height: '0.4em', borderRadius: '50%', background: t.accent, flexShrink: 0 }} />
              {name}
            </li>
          ))}
        </ul>
      )
    case 'columns':
      return (
        <ul style={{ display: 'grid', gridTemplateColumns: region.narrow ? '1fr 1fr' : '1fr 1fr 1fr', columnGap: '1.2em', rowGap: '0.3em', color: t.body }}>
          {names.map(name => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )
    default:
      return (
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45em' }}>
          {names.map(name => (
            <li key={name} style={{ background: region.tint ? '#ffffff' : t.chipBg, color: t.chipFg, borderRadius: 999, padding: '0.28em 0.85em', fontSize: '0.9em', fontWeight: 500 }}>
              {name}
            </li>
          ))}
        </ul>
      )
  }
}

// ---------------------------------------------------------------------------
// Sections
// ---------------------------------------------------------------------------

/** Draws one section, or nothing when it has no content. */
export function renderSection(key: SectionKey, resume: ResumeData, ctx: Ctx): React.ReactNode {
  const { c, region } = ctx
  const t = toneFor(region.light, c)
  const title = sectionTitle(resume, key)
  const wrap = (body: React.ReactNode) => (
    <section key={key}>
      <Heading title={title} c={c} region={region} />
      {body}
    </section>
  )
  const stack = (children: React.ReactNode) => <div style={{ display: 'grid', rowGap: c.itemGap }}>{children}</div>

  if (key === 'contact') {
    return (
      <section key={key} style={{ color: t.body, fontSize: '0.92em' }}>
        <ContactStack contact={resume.contact} icons={c.contactIcons} iconClassName="opacity-80" />
      </section>
    )
  }

  if (key.startsWith('extra:')) {
    const extra = resume.extraSections.find(section => `extra:${section.id}` === key)
    if (!extra || !extra.details.trim()) return null
    return wrap(<Bullets text={extra.details} c={c} region={region} />)
  }

  switch (key) {
    case 'summary':
      return resume.summary ? wrap(<p style={{ color: t.body }}>{resume.summary}</p>) : null
    case 'experience':
      return resume.experiences.length
        ? wrap(
            stack(
              resume.experiences.map(exp => (
                <Entry key={exp.id} title={exp.role} sub={exp.company} meta={exp.date} c={c} region={region}>
                  <Bullets text={exp.details} c={c} region={region} />
                </Entry>
              ))
            )
          )
        : null
    case 'projects':
      return resume.projects.length
        ? wrap(
            stack(
              resume.projects.map(project => (
                <Entry key={project.id} title={project.name} meta={project.link} c={c} region={region}>
                  <Bullets text={project.details} c={c} region={region} />
                </Entry>
              ))
            )
          )
        : null
    case 'education':
      return resume.education.length ? wrap(stack(resume.education.map(edu => <Entry key={edu.id} title={edu.degree} sub={edu.school} meta={edu.date} c={c} region={region} />))) : null
    case 'certifications':
      return resume.certifications.length ? wrap(stack(resume.certifications.map(cert => <Entry key={cert.id} title={cert.name} sub={cert.issuer} meta={cert.date} c={c} region={region} />))) : null
    case 'skills':
      return resume.skills.length ? wrap(<Skills resume={resume} c={c} region={region} />) : null
    case 'languages':
      return resume.languages.length
        ? wrap(<p style={{ color: t.body }}>{resume.languages.map(language => (language.level ? `${language.name} (${language.level})` : language.name)).join('  ·  ')}</p>)
        : null
    default:
      return null
  }
}
