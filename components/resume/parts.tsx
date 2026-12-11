import { formatDateRange, toBullets } from '@/lib/resumeData'
import { Inline } from './inline'
import type { Certification, Contact, ExtraSection, Language, Project, ResumeData } from '@/lib/types'

export type TemplateProps = { resume: ResumeData }

/** Each template supplies its own section heading so the shared blocks below match its style. */
export type HeadingComponent = (props: { children: string }) => JSX.Element

export const join = (parts: string[], separator = ' · ') => parts.filter(Boolean).join(separator)

/** The text shown in the name/title slots when a field is still empty. */
export const displayName = (resume: ResumeData) => resume.name || 'Your Name'
export const displayTitle = (resume: ResumeData) => resume.title || 'Professional Title'

/** Round profile photo. Renders nothing when the resume has no photo. */
/** A skill with a thin level meter underneath (level 1 to 5). */
export function SkillMeter({ name, level, light = false, className = '' }: { name: string; level: number; light?: boolean; className?: string }) {
  return (
    <div className={className}>
      <p>{name}</p>
      {level > 0 && (
        <div className={`mt-1 h-[3px] w-full rounded-full ${light ? 'bg-white/25' : 'bg-black/10'}`}>
          <div className={`h-full rounded-full ${light ? 'bg-white' : 'bg-[var(--r-accent)]'}`} style={{ width: `${level * 20}%` }} />
        </div>
      )}
    </div>
  )
}

const SHAPES = { circle: 'rounded-full', rounded: 'rounded-2xl', square: 'rounded-sm' } as const

export function Avatar({ src, size, shape = 'circle', className = '' }: { src: string; size: number; shape?: keyof typeof SHAPES; className?: string }) {
  if (!src) return null
  return (
    // A plain img keeps the photo inline in the printed PDF; it is a small data URL, not a remote image.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={size} height={size} className={`shrink-0 object-cover ${SHAPES[shape]} ${className}`} style={{ width: size, height: size }} />
  )
}

// ---------------------------------------------------------------------------
// Bullets
// ---------------------------------------------------------------------------

type BulletStyle = 'disc' | 'dash'

/** Renders free-text details: a paragraph for one line, a bulleted list for several. */
export function Details({ text, className = '', bullet = 'disc' }: { text: string; className?: string; bullet?: BulletStyle }) {
  const lines = toBullets(text)
  if (lines.length === 0) return null
  if (lines.length === 1) return <p className={className}><Inline text={lines[0]} /></p>

  if (bullet === 'dash') {
    return (
      <ul className={`space-y-0.5 ${className}`}>
        {lines.map((line, i) => (
          <li key={i} className="relative pl-3.5 before:absolute before:left-0 before:content-['–'] before:text-[color:var(--r-accent)]">
            <Inline text={line} />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <ul className={`list-disc space-y-0.5 pl-4 marker:text-[color:var(--r-accent)] ${className}`}>
      {lines.map((line, i) => (
        <li key={i}><Inline text={line} /></li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Contact details
// ---------------------------------------------------------------------------

type ContactKind = 'email' | 'phone' | 'location' | 'link'

const ICON_PATHS: Record<ContactKind, string> = {
  email: 'M3 6h18v12H3zM3 7l9 6 9-6',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  location: 'M12 21s-7-6.2-7-11a7 7 0 1114 0c0 4.8-7 11-7 11zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1'
}

function ContactIcon({ kind, className = '' }: { kind: ContactKind; className?: string }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={ICON_PATHS[kind]} />
    </svg>
  )
}

function contactEntries(contact: Contact): Array<{ kind: ContactKind; value: string }> {
  return [
    { kind: 'email' as const, value: contact.email },
    { kind: 'phone' as const, value: contact.phone },
    { kind: 'location' as const, value: contact.location },
    { kind: 'link' as const, value: contact.linkedin },
    { kind: 'link' as const, value: contact.website },
    ...contact.links.map(value => ({ kind: 'link' as const, value }))
  ].filter(entry => entry.value)
}

type ContactProps = { contact: Contact; className?: string; iconClassName?: string; icons?: boolean }

/** Contact details on one wrapping row, each with a small icon. */
export function ContactRow({ contact, className = '', iconClassName = '', icons = true }: ContactProps) {
  const entries = contactEntries(contact)
  if (entries.length === 0) return null
  return (
    <ul className={`flex flex-wrap items-center gap-x-4 gap-y-1 ${className}`}>
      {entries.map(entry => (
        <li key={entry.kind + entry.value} className="flex items-center gap-1.5">
          {icons && <ContactIcon kind={entry.kind} className={iconClassName} />}
          <span>{entry.value}</span>
        </li>
      ))}
    </ul>
  )
}

/** Contact details stacked vertically, for sidebars and right-aligned headers. */
export function ContactStack({ contact, className = '', iconClassName = '', icons = true }: ContactProps) {
  const entries = contactEntries(contact)
  if (entries.length === 0) return null
  return (
    <ul className={`space-y-1 ${className}`}>
      {entries.map(entry => (
        <li key={entry.kind + entry.value} className="flex items-start gap-2 break-all">
          {icons && <ContactIcon kind={entry.kind} className={`mt-[3px] ${iconClassName}`} />}
          <span>{entry.value}</span>
        </li>
      ))}
    </ul>
  )
}

/** Plain text contact line without icons, for the quietest designs. */
export function ContactLine({ contact, className = '' }: { contact: Contact; className?: string }) {
  const entries = contactEntries(contact)
  if (entries.length === 0) return null
  return <p className={className}>{entries.map(entry => entry.value).join('  ·  ')}</p>
}

// ---------------------------------------------------------------------------
// Entries (a job, a degree, a project...)
// ---------------------------------------------------------------------------

type EntryProps = {
  title: string
  meta?: string
  sub?: string
  children?: React.ReactNode
  className?: string
  titleClass?: string
  metaClass?: string
  subClass?: string
}

/** Title with a right-aligned date, an optional sub line, and free content below. Never split across pages. */
export function Entry({
  title,
  meta,
  sub,
  children,
  className = '',
  titleClass = 'font-semibold text-gray-900',
  metaClass = 'text-xs text-gray-500',
  subClass = 'text-[13px] text-gray-600'
}: EntryProps) {
  return (
    <div className={`break-inside-avoid ${className}`}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className={titleClass}>{title}</h3>
        {meta && <span className={`shrink-0 tabular-nums ${metaClass}`}>{formatDateRange(meta)}</span>}
      </div>
      {sub && <p className={subClass}>{sub}</p>}
      {children}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sections shared by every template
// ---------------------------------------------------------------------------

const BODY = 'text-[13px] leading-relaxed text-gray-700'

export function ProjectsSection({ items, Heading, className = 'mb-6' }: { items: Project[]; Heading: HeadingComponent; className?: string }) {
  if (items.length === 0) return null
  return (
    <section className={className}>
      <Heading>Projects</Heading>
      <div className="space-y-3.5">
        {items.map(project => (
          <Entry key={project.id} title={project.name} meta={project.link} metaClass="text-xs text-[color:var(--r-strong)]">
            <Details text={project.details} className={`mt-1 ${BODY}`} />
          </Entry>
        ))}
      </div>
    </section>
  )
}

export function CertificationsSection({ items, Heading, className = 'mb-6' }: { items: Certification[]; Heading: HeadingComponent; className?: string }) {
  if (items.length === 0) return null
  return (
    <section className={className}>
      <Heading>Certifications</Heading>
      <div className="space-y-2">
        {items.map(cert => (
          <Entry key={cert.id} title={cert.name} meta={cert.date} sub={cert.issuer} titleClass="text-[13px] font-medium text-gray-900" subClass="text-xs text-gray-500" />
        ))}
      </div>
    </section>
  )
}

/** User-defined sections (Awards, Volunteering...). Each line of details is one bullet. */
export function ExtraSectionsBlock({ items, Heading, className = 'mb-6' }: { items: ExtraSection[]; Heading: HeadingComponent; className?: string }) {
  const filled = items.filter(item => item.details.trim())
  if (filled.length === 0) return null
  return (
    <>
      {filled.map(item => (
        <section key={item.id} className={className}>
          <Heading>{item.title || 'Additional information'}</Heading>
          <Details text={item.details} className={BODY} />
        </section>
      ))}
    </>
  )
}

export function LanguagesSection({ items, Heading, className = '' }: { items: Language[]; Heading: HeadingComponent; className?: string }) {
  if (items.length === 0) return null
  return (
    <section className={`break-inside-avoid ${className}`}>
      <Heading>Languages</Heading>
      <p className="text-[13px] text-gray-700">{items.map(l => (l.level ? `${l.name} (${l.level})` : l.name)).join('  ·  ')}</p>
    </section>
  )
}
