import { normalizeCanvas, defaultCanvas } from './canvas'
import { defaultCustom, normalizeCustom } from './customLayout'
import { createId } from './id'
import { isPageSize } from './page'
import { DEFAULT_TEMPLATE, isFontId, isSpacingId, isTemplateId } from './templates'
import type {
  Certification,
  Contact,
  Design,
  Education,
  Experience,
  ExtraSection,
  Language,
  ParsedResume,
  Project,
  ResumeData,
  Skill
} from './types'

export { createId }

export const emptyContact: Contact = { email: '', phone: '', location: '', linkedin: '', website: '', links: [] }
export const TEXT_SIZE = { min: 85, max: 120, step: 5, default: 100 } as const

export const defaultDesign: Design = { accent: '', font: 'sans', spacing: 'standard', textSize: TEXT_SIZE.default, pageSize: 'a4', skillLevels: false }

export function createEmptyResume(): ResumeData {
  return {
    name: '',
    title: '',
    summary: '',
    contact: { ...emptyContact },
    photo: '',
    experiences: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    extraSections: [],
    template: DEFAULT_TEMPLATE,
    design: { ...defaultDesign },
    custom: defaultCustom(),
    canvas: defaultCanvas()
  }
}

export const newExperience = (): Experience => ({ id: createId(), role: '', company: '', date: '', details: '' })
export const newEducation = (): Education => ({ id: createId(), degree: '', school: '', date: '' })
export const newSkill = (name: string): Skill => ({ id: createId(), name, level: 0 })
export const newProject = (): Project => ({ id: createId(), name: '', link: '', details: '' })
export const newCertification = (): Certification => ({ id: createId(), name: '', issuer: '', date: '' })
export const newLanguage = (): Language => ({ id: createId(), name: '', level: '' })
export const newExtraSection = (): ExtraSection => ({ id: createId(), title: '', details: '' })

/** A neutral silhouette so photo templates look right in the gallery before a photo is uploaded. */
const SAMPLE_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#cbd5e1"/><circle cx="50" cy="38" r="18" fill="#f8fafc"/><path d="M14 100c2-26 18-38 36-38s34 12 36 38z" fill="#f8fafc"/></svg>'
  )

/** Sample content used for template thumbnails and for previewing an empty resume. */
export const SAMPLE_RESUME: ResumeData = {
  name: 'Alex Morgan',
  title: 'Senior Product Designer',
  summary:
    'Product designer with 8 years of experience shipping consumer and B2B software. Led design for a payments redesign that lifted conversion by 18%.',
  photo: SAMPLE_PHOTO,
  contact: {
    email: 'alex.morgan@example.com',
    phone: '+1 555 010 2030',
    location: 'Austin, TX',
    linkedin: 'linkedin.com/in/alexmorgan',
    website: 'alexmorgan.design',
    links: ['github.com/alexm']
  },
  experiences: [
    {
      id: 'sample-exp-1',
      role: 'Senior Product Designer',
      company: 'Northwind, Austin',
      date: 'Jan 2021 - Present',
      details:
        'Lead design for the checkout team of 12 across web and mobile.\nRebuilt the design system, cutting design-to-dev handoff time by 40%.\nRan 30+ usability studies that shaped the 2024 payments roadmap.\nMentored 4 designers, two of whom were promoted to senior.'
    },
    {
      id: 'sample-exp-2',
      role: 'Product Designer',
      company: 'Brightside, Remote',
      date: 'Jun 2018 - Dec 2020',
      details:
        'Designed onboarding flows used by 2M+ people.\nPartnered with engineering to ship a redesigned dashboard in 6 weeks.\nIntroduced weekly design critiques that raised release quality.'
    },
    {
      id: 'sample-exp-3',
      role: 'UX Designer',
      company: 'Fieldstone Labs, Chicago',
      date: 'Aug 2016 - May 2018',
      details: 'Created prototypes and specs for a logistics platform.\nCut support tickets by 22% with a clearer returns flow.'
    }
  ],
  education: [
    { id: 'sample-edu-1', degree: 'B.A. Interaction Design', school: 'State University', date: '2012 - 2016' },
    { id: 'sample-edu-2', degree: 'Certificate in Product Management', school: 'General Assembly', date: '2019' }
  ],
  skills: ['Figma', 'Design systems', 'User research', 'Prototyping', 'Accessibility', 'HTML & CSS', 'Usability testing', 'Workshop facilitation'].map(
    (name, i) => ({ id: `sample-skill-${i}`, name, level: [5, 5, 4, 4, 4, 3, 4, 3][i] ?? 0 })
  ),
  projects: [
    { id: 'sample-proj-1', name: 'Open design tokens', link: 'github.com/alexm/tokens', details: 'A token library adopted by 3 teams.\nReduced theme bugs by 60%.' }
  ],
  certifications: [{ id: 'sample-cert-1', name: 'Certified Usability Analyst', issuer: 'HFI', date: '2020' }],
  languages: [
    { id: 'sample-lang-1', name: 'English', level: 'Native' },
    { id: 'sample-lang-2', name: 'Spanish', level: 'Fluent' }
  ],
  extraSections: [{ id: 'sample-extra-1', title: 'Awards', details: 'Design Excellence Award, Northwind (2023)\nSpeaker, UX Week (2022)' }],
  template: DEFAULT_TEMPLATE,
  design: { ...defaultDesign },
  custom: defaultCustom(),
  canvas: defaultCanvas()
}

const text = (value: unknown, max = 5000): string => (typeof value === 'string' ? value.slice(0, max) : '')
const list = (value: unknown, max = 50): unknown[] => (Array.isArray(value) ? value.slice(0, max) : [])
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
/** Only small JPEG/PNG data URLs are kept, so a bad payload can never bloat the stored resume. */
const MAX_PHOTO_CHARS = 150_000
const PHOTO_PATTERN = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/
const photoOf = (value: unknown): string =>
  typeof value === 'string' && value.length <= MAX_PHOTO_CHARS && PHOTO_PATTERN.test(value) ? value : ''

const idOf = (value: Record<string, unknown>) => text(value.id, 80) || createId()

/**
 * Coerces untrusted input (API payloads, localStorage, old database rows, parser output)
 * into a valid ResumeData. Unknown fields are dropped and missing ones are filled in,
 * so the rest of the app never has to defend against partial data.
 */
export function normalizeResume(input: unknown): ResumeData {
  const raw = record(input)
  const contact = record(raw.contact)
  const design = record(raw.design)

  return {
    name: text(raw.name, 200),
    title: text(raw.title, 200),
    summary: text(raw.summary, 3000),
    contact: {
      email: text(contact.email, 200),
      phone: text(contact.phone, 60),
      location: text(contact.location, 200),
      linkedin: text(contact.linkedin, 300),
      website: text(contact.website, 300),
      links: list(contact.links, 6).map(link => text(link, 200).trim()).filter(Boolean)
    },
    photo: photoOf(raw.photo),
    experiences: list(raw.experiences).map(item => {
      const e = record(item)
      return { id: idOf(e), role: text(e.role, 200), company: text(e.company, 200), date: text(e.date, 100), details: text(e.details, 4000) }
    }),
    education: list(raw.education).map(item => {
      const e = record(item)
      return { id: idOf(e), degree: text(e.degree, 200), school: text(e.school, 200), date: text(e.date, 100) }
    }),
    skills: dedupeSkills(
      list(raw.skills, 100).map((item): Skill => {
        const s = record(item)
        return { id: idOf(s), name: text(s.name, 80).trim(), level: Math.min(5, Math.max(0, Math.round(Number(s.level) || 0))) }
      })
    ),
    projects: list(raw.projects).map(item => {
      const p = record(item)
      return { id: idOf(p), name: text(p.name, 200), link: text(p.link, 300), details: text(p.details, 3000) }
    }),
    certifications: list(raw.certifications).map(item => {
      const c = record(item)
      return { id: idOf(c), name: text(c.name, 200), issuer: text(c.issuer, 200), date: text(c.date, 100) }
    }),
    languages: list(raw.languages, 20).map(item => {
      const l = record(item)
      return { id: idOf(l), name: text(l.name, 80), level: text(l.level, 80) }
    }),
    extraSections: list(raw.extraSections, 10).map(item => {
      const s = record(item)
      return { id: idOf(s), title: text(s.title, 100), details: text(s.details, 3000) }
    }),
    template: isTemplateId(raw.template) ? raw.template : DEFAULT_TEMPLATE,
    design: {
      accent: /^#[0-9a-f]{6}$/i.test(text(design.accent, 7)) ? text(design.accent, 7) : '',
      font: isFontId(design.font) ? design.font : 'sans',
      spacing: isSpacingId(design.spacing) ? design.spacing : 'standard',
      textSize: typeof design.textSize === 'number' && Number.isFinite(design.textSize) ? Math.min(TEXT_SIZE.max, Math.max(TEXT_SIZE.min, Math.round(design.textSize))) : TEXT_SIZE.default,
      pageSize: isPageSize(design.pageSize) ? design.pageSize : 'a4',
      skillLevels: design.skillLevels === true
    },
    custom: normalizeCustom(raw.custom),
    canvas: normalizeCanvas(raw.canvas)
  }
}

function dedupeSkills(skills: Skill[]): Skill[] {
  const seen = new Set<string>()
  return skills.filter(skill => {
    const key = skill.name.toLowerCase()
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/** An imported resume replaces the content entirely; only the visual choices are kept. */
export function resumeFromParsed(parsed: ParsedResume, current: ResumeData): ResumeData {
  return { ...normalizeResume(parsed), photo: current.photo, template: current.template, design: current.design, custom: current.custom, canvas: current.canvas }
}

export function isResumeEmpty(data: ResumeData): boolean {
  return (
    !data.name &&
    !data.title &&
    !data.summary &&
    !data.experiences.length &&
    !data.education.length &&
    !data.skills.length &&
    !data.projects.length &&
    !data.certifications.length &&
    !data.languages.length &&
    !data.extraSections.length
  )
}

/**
 * Shows a date range the way polished resumes do: "Jan 2020 — Present". Only strings that really are
 * a range of two dates are touched, so links and other text pass through unchanged.
 */
export function formatDateRange(value: string): string {
  const match = value.match(/^((?:\S.*?)?\d{4}|\d{1,2}\/\d{4})\s*[-–—]\s*((?:\S.*?)?\d{4}|present|current|now|ongoing|today)$/i)
  return match ? `${match[1]} — ${match[2]}` : value
}

/** Splits free-text details into bullet lines, stripping any leading bullet markers. */
export function toBullets(details: string): string[] {
  return details
    .split(/\r?\n/)
    .map(line => line.replace(/^\s*[-•*–▪●◦·]\s*/, '').trim())
    .filter(Boolean)
}

export function contactItems(contact: Contact): string[] {
  return [contact.email, contact.phone, contact.location, contact.linkedin, contact.website, ...contact.links].filter(Boolean)
}
