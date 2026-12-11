import { createId, emptyContact } from '../resumeData'
import { findCatalogSkills } from '../skillsCatalog'
import { layoutPageText, type PdfTextItem } from './pdfLayout'
import type { Certification, Contact, Education, Experience, Language, ParsedResume, Project, Skill } from '../types'

export type ParseResult = { parsed: ParsedResume; warnings: string[] }

// ---------------------------------------------------------------------------
// Patterns
// ---------------------------------------------------------------------------

const MONTH = String.raw`(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?,?\s+`
const DATE_POINT = String.raw`(?:(?:${MONTH})?(?:19|20)\d{2}|\d{1,2}\/(?:19|20)\d{2})`
const DATE_END = String.raw`(?:${DATE_POINT}|present|current|now|ongoing|today)`
const DATE_RANGE = new RegExp(String.raw`(${DATE_POINT})\s*(?:-|–|—|to|until|till)\s*(${DATE_END})`, 'i')
const DATE_SINGLE = new RegExp(String.raw`(?:expected\s+|graduated\s+|class of\s+)?(?:${MONTH})?(?:19|20)\d{2}`, 'i')

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/
const LINKEDIN = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:in|pub)\/[\w\-%.]+\/?/i
const URL_PATTERN =
  /(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|io|dev|me|net|org|co|design|app|tech|ai|xyz|in|uk)(?:\/[^\s|,;)]*)?/i
const BULLET = /^[•\-*–—▪●◦·►➢✓➤■□]\s*/
const SEPARATORS = /\s*[|•·●▪]\s*|\s{2,}|\s[-–—]\s/

const DEGREE_WORDS =
  /\b(bachelor|master|doctor|diploma|associate|certificate|mba|ph\.?d|b\.?\s?sc?\b|m\.?\s?sc?\b|b\.?\s?(a|e|tech|com|eng)\b|m\.?\s?(a|e|tech|com|eng)\b|bsc|msc|btech|mtech|b\.?s\.?|m\.?s\.?|high school|higher secondary|senior secondary|secondary|intermediate|hsc|ssc|mca|bca|bba|pgdm|llb|llm|gcse|a levels|ged|a\.?a\.?s?)\b/i
const SCHOOL_WORDS = /\b(universit|college|institute|school|academy|polytechnic|conservatory|iit|mit)/i
const COMPANY_WORDS =
  /\b(inc|llc|ltd|limited|corp|corporation|company|co\.|gmbh|plc|group|technologies|technology|solutions|systems|labs|studio|studios|bank|partners|consulting|services|agency|foundation|university|hospital|software|pvt)\b/i
const ROLE_WORDS =
  /\b(engineer|developer|manager|designer|analyst|lead|director|intern|consultant|specialist|architect|officer|associate|assistant|administrator|coordinator|scientist|head|vp|president|founder|owner|executive|representative|technician|teacher|nurse|accountant|editor|writer|programmer|tester|qa)\b/i

type SectionKey =
  | 'header'
  | 'contact'
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'other'

const HEADINGS: Record<Exclude<SectionKey, 'header'>, string[]> = {
  contact: ['contact', 'contact info', 'contact information', 'contact details', 'personal details', 'personal information', 'personal info', 'details'],
  summary: ['summary', 'professional summary', 'profile', 'professional profile', 'objective', 'career objective', 'about', 'about me', 'career summary', 'executive summary', 'personal statement'],
  experience: ['experience', 'work experience', 'professional experience', 'employment', 'employment history', 'work history', 'career history', 'relevant experience', 'internships', 'internship experience', 'professional background', 'professional history', 'employment experience', 'career experience', 'work experience and internships', 'professional experience and internships', 'experience summary'],
  education: ['education', 'academic background', 'academics', 'education and training', 'education & training', 'qualifications', 'academic qualifications', 'educational background', 'academic history', 'education history', 'academic qualification'],
  skills: ['skills', 'top skills', 'technical skills', 'core skills', 'key skills', 'core competencies', 'competencies', 'skills & tools', 'skills and tools', 'technologies', 'tools & technologies', 'skills summary', 'areas of expertise', 'expertise', 'technical expertise', 'skills & expertise', 'strengths', 'key strengths', 'core strengths', 'professional skills', 'technical proficiency', 'technical proficiencies', 'additional skills', 'tools', 'software skills', 'skills and expertise'],
  projects: ['projects', 'personal projects', 'key projects', 'selected projects', 'academic projects', 'side projects', 'open source', 'project experience'],
  certifications: ['certifications', 'certificates', 'licenses & certifications', 'licenses and certifications', 'certifications & training', 'courses', 'training', 'professional development', 'certification'],
  languages: ['languages', 'language skills', 'languages known', 'known languages', 'language proficiency'],
  other: ['awards', 'honors', 'honours', 'achievements', 'awards & honors', 'honors awards', 'interests', 'hobbies', 'references', 'publications', 'patents', 'recommendations', 'volunteer', 'volunteering', 'volunteer experience', 'activities', 'extracurricular activities', 'extracurriculars', 'additional information', 'declaration']
}

// ---------------------------------------------------------------------------
// Text preparation
// ---------------------------------------------------------------------------

const PAGE_FOOTER = /^(page\s+\d+(\s+(of|\/)\s+\d+)?|\d+\s*\/\s*\d+)$/i

/** PDF and Word extraction leave private-use bullets, ligatures and odd spacing behind. */
function prepareLines(raw: string): string[] {
  return raw
    .normalize('NFKC') // folds ligatures to plain letters, plus non-breaking spaces and full-width forms
    .replace(/\p{Co}/gu, '•') // icon-font bullets
    .replace(/\p{Cf}/gu, '') // zero-width characters
    // OCR reads a capital I as a lowercase L, and a bullet dot as « or +. Only well-known spots are repaired.
    .replace(/\bOpenAl\b/g, 'OpenAI')
    .replace(/\bAl(?=[- ](?:powered|driven|based|assisted|enabled|teams?|tools?|agents?|workflows?|automation|APIs?|models?)\b)/g, 'AI')
    .replace(/\bUl(s?)\b/g, 'UI$1')
    .replace(/\.lO\b/g, '.IO')
    .replace(/^[«»]\s*/gm, '• ')
    .replace(/^[+¢]\s+(?=[A-Z])/gm, '• ')
    .replace(/\t/g, '  ')
    .split(/\r?\n|\r/)
    .map(line => line.trim())
    .filter(line => line && !PAGE_FOOTER.test(line))
}

const normalizeHeading = (line: string) =>
  line
    .toLowerCase()
    .replace(/[^a-z&\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function matchHeading(line: string): Exclude<SectionKey, 'header'> | null {
  if (line.length > 48 || BULLET.test(line)) return null
  // A wrapped sentence can leave a single word such as "projects." alone on a line. Real headings start
  // with a capital letter and do not end like a sentence.
  if (!/^[A-Z]/.test(line) || /[.,;]$/.test(line)) return null
  const normalized = normalizeHeading(line)
  for (const [key, aliases] of Object.entries(HEADINGS)) {
    if (aliases.includes(normalized)) return key as Exclude<SectionKey, 'header'>
  }
  return null
}

const isUnknownHeading = (line: string) => {
  const words = line.replace(/:$/, '').split(/\s+/)
  // A job title in capitals ("SENIOR PRODUCT DESIGNER") sits under a name and is not a heading.
  return /^[A-Z][A-Z\s]{5,38}:?$/.test(line) && words.length >= 2 && words.length <= 4 && words.every(word => word.length >= 4) && !ROLE_WORDS.test(line)
}

/** "Skills: React, Go" on a single line becomes a heading plus its content. */
function splitInlineHeading(line: string): { key: Exclude<SectionKey, 'header'>; rest: string } | null {
  const match = line.match(/^([A-Za-z &]{3,30})\s*[:–-]\s*(.{3,})$/)
  if (!match) return null
  const key = matchHeading(match[1])
  return key === 'skills' || key === 'languages' ? { key, rest: match[2] } : null
}

type Sections = Record<SectionKey, string[]>

/** Sections that live in a sidebar when a layout puts them before the person's name. */
const SIDEBAR_SECTIONS: SectionKey[] = ['contact', 'skills', 'languages', 'certifications', 'other']

/** A section the importer has no dedicated field for (Awards, Volunteering...). It is kept as a custom section. */
type OtherSection = { title: string; lines: string[] }

const toTitleCase = (value: string) => value.toLowerCase().replace(/(^|[\s&/-])([a-z])/g, (_, lead: string, ch: string) => lead + ch.toUpperCase())

/**
 * Layouts with a label column put the heading and its first line on one row
 * ("EXPERIENCE   Senior Developer   Jan 2021 - Present"). That row becomes a heading plus a line.
 */
function splitLabelRows(lines: string[]): string[] {
  return lines.flatMap(line => {
    const [label, ...rest] = line.split(/\s{3,}/)
    return rest.length > 0 && matchHeading(label) ? [label, rest.join('   ')] : [line]
  })
}

/** True when the header holds something other than contact details, such as the person's name. */
const hasIdentity = (header: string[]) =>
  header.some(line => {
    const rest = stripContactTokens(line)
    return rest.length > 0 && !isLocation(rest)
  })

function detectSections(rawLines: string[]): { sections: Sections; others: OtherSection[] } {
  const lines = splitLabelRows(rawLines)
  const sections: Sections = { header: [], contact: [], summary: [], experience: [], education: [], skills: [], projects: [], certifications: [], languages: [], other: [] }
  const others: OtherSection[] = []
  let current: SectionKey = 'header'
  // Lines of the section being read; "other" sections each get their own list.
  const target = () => (current === 'other' ? others[others.length - 1].lines : sections[current])

  for (const [index, line] of lines.entries()) {
    const heading = matchHeading(line)
    if (heading) {
      // LinkedIn exports and two-column designs list the sidebar first, so the name, headline
      // and location end up at the tail of the last sidebar section. Move them back to the header.
      const startsMainColumn = heading === 'summary' || heading === 'experience'
      if (startsMainColumn && current !== 'header' && !hasIdentity(sections.header)) {
        // A name followed by a job title can be found anywhere (sidebars often end with Education);
        // the blind "last two lines" guess is only safe in sections that are normally sidebar-only.
        sections.header.push(...(takeIdentityBlock(target()) ?? (SIDEBAR_SECTIONS.includes(current) ? takeIdentityTail(target()) : [])))
      }
      current = heading
      if (heading === 'other') others.push({ title: toTitleCase(line.replace(/[:\s]+$/, '')), lines: [] })
      continue
    }
    // A short ALL-CAPS line after a list-like section is a heading we have no name for ("VOLUNTEER WORK").
    // It becomes its own section instead of being swallowed by the section above it.
    // (One word, or short words, in capitals inside a list is more likely an acronym or tool: "AWS", "HTML & CSS".)
    // A name in capitals above a job title ("ROHAN MEHTA" / "Data Analyst") is not a heading either.
    const nameAboveTitle = ROLE_WORDS.test(lines[index + 1] ?? '')
    if (isUnknownHeading(line) && !nameAboveTitle && ['summary', 'skills', 'languages', 'certifications', 'contact', 'other'].includes(current)) {
      current = 'other'
      others.push({ title: toTitleCase(line.replace(/[:\s]+$/, '')), lines: [] })
      continue
    }
    const inline = splitInlineHeading(line)
    // "Languages: JavaScript, Go" inside Skills is a category label, not the Languages section.
    // ...and "Tools: Git, GitHub" inside Skills is one more category row of the same section.
    if (inline && inline.key !== current && !(current === 'skills' && inline.key === 'languages')) {
      current = inline.key
      sections[current].push(inline.rest)
      continue
    }
    target().push(line)
  }
  return { sections, others }
}

const isNameLine = (line: string) => {
  const words = line.split(/\s+/)
  return (
    line.length <= 40 &&
    words.length >= 2 &&
    words.length <= 4 &&
    words.every(word => /^\p{Lu}[\p{L}'.-]*$/u.test(word)) &&
    !SCHOOL_WORDS.test(line) &&
    !DEGREE_WORDS.test(line) &&
    !COMPANY_WORDS.test(line) &&
    !ROLE_WORDS.test(line)
  )
}

/**
 * Finds "Name" followed by a job title near the end of a section and removes them, together with
 * the tagline or location after them. Returns null when the section ends without such a pair.
 */
function takeIdentityBlock(section: string[]): string[] | null {
  for (let i = section.length - 2; i >= Math.max(0, section.length - 6); i--) {
    if (isNameLine(section[i]) && (ROLE_WORDS.test(section[i + 1]) || /\s(?:at|@)\s/.test(section[i + 1]))) return section.splice(i)
  }
  return null
}

/** Removes and returns the trailing name, headline and (optional) location lines of a sidebar section. */
function takeIdentityTail(section: string[]): string[] {
  const count = section.length >= 3 && isLocation(section[section.length - 1]) ? 3 : 2
  return section.length > count ? section.splice(-count, count) : []
}

// ---------------------------------------------------------------------------
// Header: name, title, contact
// ---------------------------------------------------------------------------

const stripBullet = (line: string) => line.replace(BULLET, '').trim()
const digitCount = (value: string) => (value.match(/\d/g) ?? []).length

function findPhone(text: string): string {
  for (const match of text.matchAll(/\+?\(?\d[\d\s().-]{8,}\d/g)) {
    const candidate = match[0].trim()
    const digits = digitCount(candidate)
    if (digits >= 10 && digits <= 15 && !DATE_RANGE.test(candidate)) return candidate
  }
  return ''
}

const stripContactTokens = (line: string) =>
  line
    .replace(/\b(?:mobile|phone|tel|telephone|e-?mail|contact|cell)(?:\s*(?:no\.?|number|id))?\s*[:-]/gi, ' ')
    .replace(EMAIL, ' ')
    .replace(LINKEDIN, ' ')
    .replace(new RegExp(URL_PATTERN, 'gi'), ' ')
    .replace(/\+?\(?\d[\d\s().-]{8,}\d/g, ' ')
    .replace(/\s*[|•·●▪]\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()

/** Contact details can sit in the header or in a separate "Contact" sidebar section. */
function extractContact(contactLines: string[], fullText: string): Contact {
  const area = contactLines.slice(0, 30).join('\n')
  const contact = { ...emptyContact }

  contact.email = area.match(EMAIL)?.[0] ?? fullText.match(EMAIL)?.[0] ?? ''
  contact.phone = findPhone(area) || findPhone(fullText.split('\n').slice(0, 40).join('\n'))
  contact.linkedin = (area.match(LINKEDIN) ?? fullText.match(LINKEDIN))?.[0] ?? ''

  const withoutKnown = area.replace(EMAIL, ' ').replace(LINKEDIN, ' ')
  const urls = Array.from(withoutKnown.matchAll(new RegExp(URL_PATTERN.source, 'gi')), match => match[0])
  contact.website = urls[0] ?? ''
  // GitHub, portfolios and other profile links beyond the first are kept as extra links.
  contact.links = Array.from(new Set(urls.slice(1))).slice(0, 5)

  const chunksOf = (lines: string[]) => lines.flatMap(line => line.split(/\s*[|•·●▪]\s*|\s{2,}|\s[-–—]\s/)).map(chunk => chunk.trim())
  const firstLocation = (lines: string[]) => chunksOf(lines).find(chunk => isLocation(chunk))
  const top = contactLines.slice(0, 30)
  // "India | +91 ... | name@mail.com": the place sits on the line with the email or phone, not on the tagline.
  contact.location = firstLocation(top.filter(line => EMAIL.test(line) || findPhone(line))) ?? firstLocation(top) ?? ''

  return contact
}

/** A header that gives only a country ("India | +91 ... | name@mail.com"). */
const COUNTRIES = /^(?:india|usa|u\.s\.a\.?|united states|uk|u\.k\.|united kingdom|canada|australia|germany|france|spain|italy|netherlands|ireland|singapore|uae|united arab emirates|pakistan|bangladesh|nepal|sri lanka|nigeria|kenya|south africa|brazil|mexico|philippines|indonesia|malaysia|japan|china|remote)$/i

/** "Austin, TX", "Bengaluru, Karnataka, India" or "Remote". */
function isLocation(chunk: string): boolean {
  if (chunk.length > 60 || EMAIL.test(chunk) || URL_PATTERN.test(chunk)) return false
  if (/^remote$/i.test(chunk) || COUNTRIES.test(chunk)) return true
  if (/\w\.[a-z]{1,4}\b/.test(chunk)) return false // "React.js, Next.js" is a list of tools, not a place
  return /^[A-Z][A-Za-z.'\s-]+(?:,\s*[A-Z][A-Za-z.'\s-]*)+(?:\s+\d{4,6})?$/.test(chunk) && digitCount(chunk) <= 6
}

function isContactLine(line: string): boolean {
  return stripContactTokens(line).length < line.length * 0.5 || isLocation(line)
}

function extractIdentity(headerLines: string[]): { name: string; title: string; leftovers: string[] } {
  // A header row can hold several columns ("ALEX MORGAN   +1 555 010 2030"); each one is read on its own.
  // Details separated by bars ("Founder & CEO | Jaunpur, India | +91 ... | name@mail.com") are read one by one,
  // and what is left of the identity (the job title, which may itself have two parts) is joined back with " | ".
  const lines = headerLines
    .flatMap(line => line.split(/\s{3,}/))
    .map(line =>
      line
        .split(/\s*[|•·●▪]\s*/)
        .map(chunk => stripContactTokens(chunk))
        .filter(chunk => chunk && !isLocation(chunk))
        .join(' | ')
    )
    .filter(Boolean)
  const candidates = lines.filter(line => !isLocation(line) && digitCount(line) === 0)

  const name = candidates.find(line => line.split(/\s+/).length <= 5 && line.length <= 50) ?? ''
  const afterName = candidates.slice(candidates.indexOf(name) + 1)
  const headline = afterName.find(line => line.length <= 80 && line.split(/\s+/).length <= 10 && !/[.!?]$/.test(line)) ?? ''
  // LinkedIn headlines read "Full Stack Developer at Company"; only the role is the title.
  const title = headline.replace(/\s+(?:at|@)\s+.+$/i, '')

  // Whatever follows the name and headline as running text is the summary, including a wrapped
  // second line that is short or contains numbers.
  const isIdentityLine = (line: string) => line === name || line === headline || isLocation(line)
  const firstProse = lines.findIndex(line => !isIdentityLine(line) && (line.length > 60 || wordCount(line) >= 8))
  const leftovers = firstProse === -1 ? [] : lines.slice(firstProse).filter(line => !isIdentityLine(line))
  return { name, title, leftovers }
}

// ---------------------------------------------------------------------------
// Experience
// ---------------------------------------------------------------------------

const isBullet = (line: string) => BULLET.test(line)
const isDateLine = (line: string) => !isBullet(line) && line.length <= 120 && DATE_RANGE.test(line)
const wordCount = (line: string) => line.split(/\s+/).length
const isProse = (line: string) => line.length > 90 || (wordCount(line) >= 5 && /[.!?]$/.test(line))
const SMALL_WORDS = new Set(['of', 'and', 'the', 'at', 'in', 'for', 'to', 'a', 'an', 'on', 'with', 'de'])

/**
 * Role and company lines are Title Cased ("Senior Developer", "Anna University"), while
 * achievements are sentences ("Built a billing dashboard"). PDF extraction drops bullet
 * glyphs, so capitalisation is the most reliable way to tell them apart.
 */
function looksLikeHeading(line: string): boolean {
  const words = line.split(/[\s,|/]+/).filter(word => /\w/.test(word) && !SMALL_WORDS.has(word.toLowerCase()))
  if (words.length === 0) return false
  const capitalised = words.filter(word => /^[A-Z]/.test(word)).length / words.length
  if (capitalised >= 0.6) return true
  return capitalised >= 0.4 && words.length <= 6 && (ROLE_WORDS.test(line) || COMPANY_WORDS.test(line))
}

const isHeaderLike = (line: string) => !isBullet(line) && !isDateLine(line) && !isProse(line) && looksLikeHeading(line)

const SPLIT_WITH_AT = new RegExp(String.raw`\s+(?:at|@)\s+|${SEPARATORS.source}`, 'i')

function splitParts(value: string, splitOnAt = true): string[] {
  return value
    .split(splitOnAt ? SPLIT_WITH_AT : SEPARATORS)
    .map(part => part.replace(/^[,\s]+|[,\s]+$/g, ''))
    .filter(Boolean)
}

function assignRoleAndCompany(parts: string[]): { role: string; company: string } {
  const company = (value: string) => COMPANY_WORDS.test(value) && !ROLE_WORDS.test(value)
  const role = (value: string) => ROLE_WORDS.test(value) && !COMPANY_WORDS.test(value)

  // When one part clearly names a job ("Senior Product Designer"), it is the role and the rest is the company
  // and its location, in whatever order the resume lists them.
  const roleIndex = parts.findIndex(role)
  if (parts.length > 2 && roleIndex !== -1) {
    return { role: parts[roleIndex], company: parts.filter((_, index) => index !== roleIndex).join(', ') }
  }

  const [first = '', second = '', ...rest] = parts
  const swapped = second && (company(first) || (role(second) && !role(first)))
  const [roleText, companyText] = swapped ? [second, first] : [first, second]
  return { role: roleText, company: [companyText, ...rest].filter(Boolean).join(', ') }
}

/** Some PDFs drop the spaces inside a heading ("FullStackDeveloper"); three or more capitalised pieces are split apart again. */
// Only words that contain a job word are split ("FullStackDeveloper"); a name written as one word ("BrandsOverMoon") is kept.
const unglue = (value: string) =>
  value.replace(/\b(?:[A-Z][a-z]+){3,}\b/g, word => {
    const spaced = word.replace(/([a-z])([A-Z])/g, '$1 $2')
    return ROLE_WORDS.test(spaced) ? spaced : word
  })

const EMPLOYMENT_META = /\b(?:full[- ]?time|part[- ]?time|contract|freelance|self[- ]employed|remote|hybrid|on[- ]?site|internship)\b/i

type DraftExperience = { headerParts: string[]; location: string; date: string; details: string[]; wraps: boolean }

// LinkedIn appends durations such as "(3 years 7 months)" to every date range.
const DURATION = /\(?\b\d+\s*(?:yrs?|years?|mos?|months?)\b(?:\s*\d+\s*(?:yrs?|years?|mos?|months?)\b)?\)?/gi

/** True when `line` carries on a sentence the PDF wrapped (bullet glyphs are lost in PDF text, so wraps look like new bullets). */
function continuesPrevious(previous: string | undefined, line: string): boolean {
  if (!previous || isBullet(line) || /[.!?;:]$/.test(previous)) return false
  return /^[a-z(]/.test(line) || previous.length >= 85
}

function pushDetail(details: string[], line: string) {
  const text = stripBullet(line)
  if (continuesPrevious(details[details.length - 1], line)) details[details.length - 1] += ` ${text}`
  else details.push(text)
}

function extractExperiences(lines: string[]): Experience[] {
  const drafts: DraftExperience[] = []
  let current: DraftExperience | null = null
  let pending: string[] = []

  const closeWithLeftovers = (leftovers: string[]) => {
    if (leftovers.length && current) current.details.push(...leftovers)
  }

  for (const line of lines) {
    if (isDateLine(line)) {
      const range = line.match(DATE_RANGE)![0]
      const remainder = line
        .replace(range, ' ')
        .replace(DURATION, ' ')
        .replace(/\(\s*\)|\[\s*\]/g, ' ')
        .replace(/^[\s,|•·–—-]+|[\s,|•·–—-]+$/g, '')
      let parts = splitParts(remainder)

      const consumed = pending.slice(-2)
      closeWithLeftovers(pending.slice(0, -2))
      if (!consumed.length && parts.length === 1 && remainder.includes(', ')) parts = remainder.split(/,\s+(.+)/).filter(Boolean)

      // A company list that ends in a comma carries on in the next line ("BrandsOverMoon, Makos Infotech," / "Tata Steel").
      const wraps = /,\s*$/.test(line.replace(range, ' ').trim())
      current = { headerParts: [...consumed.flatMap(line => splitParts(line)), ...parts], location: '', date: range.trim(), details: [], wraps }
      drafts.push(current)
      pending = []
    } else if (current && current.wraps && current.details.length === 0 && current.headerParts.length > 0 && !isBullet(line) && !EMPLOYMENT_META.test(line) && isHeaderLike(line)) {
      current.headerParts[current.headerParts.length - 1] += `, ${line}`
      current.wraps = false
    } else if (current && current.details.length === 0 && !current.location && pending.length === 0 && !isBullet(line) && line.length <= 60 && EMPLOYMENT_META.test(line)) {
      // "India (Full-time)", "Self-Employed   Remote": where and how the job was done, not an achievement.
      current.location = line.split(/\s*[|·•]\s*|\s{2,}/).filter(Boolean).join(', ')
    } else if (!isHeaderLike(line)) {
      pending = []
      if (current) pushDetail(current.details, line)
    } else if (current && current.details.length === 0 && current.headerParts.length >= 2 && !current.location && pending.length === 0 && isLocation(line)) {
      current.location = line
    } else if (
      current &&
      current.details.length === 0 &&
      pending.length === 0 &&
      // A second header line is the role (or company) -- and so is a line naming a job when none has been found yet.
      (current.headerParts.length < 2 || (ROLE_WORDS.test(line) && !current.headerParts.some(part => ROLE_WORDS.test(part))))
    ) {
      current.headerParts.push(...splitParts(line))
    } else {
      pending.push(line)
    }
  }
  closeWithLeftovers(pending)

  return drafts.map(draft => {
    const { role, company } = assignRoleAndCompany(draft.headerParts)
    return { id: createId(), role: unglue(role), company: unglue([company, draft.location].filter(Boolean).join(', ')), date: draft.date, details: draft.details.join('\n') }
  })
}

// ---------------------------------------------------------------------------
// Education
// ---------------------------------------------------------------------------

function extractEducation(lines: string[]): Education[] {
  const entries: Education[] = []
  let current: Education = { id: createId(), degree: '', school: '', date: '' }

  const isBlank = (entry: Education) => !entry.degree && !entry.school && !entry.date
  const flush = () => {
    if (!isBlank(current)) entries.push(current)
    current = { id: createId(), degree: '', school: '', date: '' }
  }
  // Two pieces of the same line that claim one field ("Bachelor of Technology - BTech") belong
  // to the same entry and are joined. A repeat from an earlier line starts a new entry.
  let lineFields = new Set<string>()
  const assign = (field: 'degree' | 'school' | 'date', value: string) => {
    if (current[field] && lineFields.has(field)) {
      current[field] = `${current[field]}, ${value}`
    } else {
      if (current[field]) flush()
      current[field] = value
    }
    lineFields.add(field)
  }

  // "B.A. Economics, UC Berkeley" or "University of California, Berkeley": split on commas,
  // then let each piece take the role (degree or school) its neighbour does not have.
  const assignPart = (part: string) => {
    const kind = (piece: string) => (SCHOOL_WORDS.test(piece) ? 'school' : DEGREE_WORDS.test(piece) ? 'degree' : 'unknown')
    const pieces = part.split(/,\s*/).filter(Boolean)
    const kinds = pieces.map(kind)

    pieces.forEach((piece, i) => {
      let role = kinds[i]
      if (role === 'unknown') {
        const previous = kinds[i - 1]
        // A degree that already names its field ("Certificate in Product Management") is followed by the school.
        if (previous === 'degree') role = /\bin\b/i.test(pieces[i - 1]) ? 'school' : 'degree' // "BTech, Computer Science"
        else if (previous === 'school') role = 'detail' // location: "University of California, Berkeley"
        else if (kinds[i + 1] === 'degree') role = 'school' // "UC Berkeley, B.A. Economics"
        else if (kinds[i + 1] === 'school') role = 'degree' // "Higher Secondary, ABC Junior College"
        else role = current.degree ? 'school' : 'degree'
      }
      if (role === 'detail') current.school = `${current.school}, ${piece}`
      else assign(role === 'school' ? 'school' : 'degree', piece)
    })
  }

  const addText = (text: string) => {
    lineFields = new Set()
    for (const part of splitParts(text, false)) assignPart(part)
  }

  // Narrow columns wrap an entry over several lines before its date ("Certificate in Product" /
  // "Management" / "General Assembly" / "2019"). Lines without a comma are put back together:
  // everything before the school is the degree, and a school with no telltale word is the last line.
  const mergeWrapped = (texts: string[]): string[] => {
    if (texts.length < 2 || texts.some(text => text.includes(','))) return texts
    const kinds = texts.map(text => (SCHOOL_WORDS.test(text) ? 'school' : DEGREE_WORDS.test(text) ? 'degree' : 'unknown'))
    const schoolAt = kinds.includes('school') ? kinds.indexOf('school') : kinds[kinds.length - 1] === 'unknown' ? texts.length - 1 : -1
    if (schoolAt < 1) return texts
    const rest = texts.slice(schoolAt + 1)
    return [texts.slice(0, schoolAt).join(' '), [texts[schoolAt], ...rest].join(', ')]
  }

  // Lines wait here until the date that ends their entry shows up.
  let pending: string[] = []
  const settle = (date: string) => {
    for (const text of mergeWrapped(pending)) addText(text)
    pending = []
    if (date) {
      lineFields = new Set()
      assign('date', date)
    }
  }

  for (const rawLine of lines) {
    const line = stripBullet(rawLine)
    const date = line.match(DATE_RANGE)?.[0] ?? line.match(DATE_SINGLE)?.[0] ?? ''
    const rest = (date ? line.replace(date, ' ') : line).replace(/\(\s*\)/g, ' ').replace(/^[\s,|•·–—-]+|[\s,|•·–—-]+$/g, '')

    // Descriptive extras (GPA, honours) never start a new entry on their own.
    if (rest && /^(gpa|cgpa|grade|honou?rs?|cum laude|coursework|relevant)/i.test(rest)) continue
    if (rest) pending.push(rest)
    if (date) settle(date)
  }
  // Entries with no dates at all are read line by line.
  for (const text of pending) addText(text)
  flush()

  return entries
}

// ---------------------------------------------------------------------------
// Skills, languages, certifications, projects
// ---------------------------------------------------------------------------

function extractSkills(skillLines: string[], fullText: string): Skill[] {
  const found = new Map<string, string>()
  const add = (name: string) => {
    const clean = name.replace(BULLET, '').replace(/^[\s:]+|[\s.:]+$/g, '')
    if (clean.length > 1 && clean.length <= 60 && wordCount(clean) <= 7) found.set(clean.toLowerCase(), clean)
  }

  // A long comma-separated list that wraps leaves a skill split across two lines ("Workshop" / "facilitation").
  const joined: string[] = []
  for (const line of skillLines) {
    const previous = joined[joined.length - 1]
    const wrapped =
      previous &&
      (/^[|,;•·]/.test(line) || // the list carries on: "| Usability testing"
        (previous.includes(',') && previous.length >= 60 && !/[,;.]$/.test(previous) && !/[:,;|•]/.test(line)) ||
        // A long line that stops mid-list and goes on without starting a new "Label:" ("Styled" / "Components, Vite").
        (previous.length >= 80 && !/[,;.:]$/.test(previous) && !/^[A-Z][^:,]{1,30}:\s/.test(line)))
    if (wrapped) joined[joined.length - 1] = `${previous} ${line}`
    else joined.push(line)
  }

  for (const line of joined) {
    // "Frameworks: React, Vue" keeps the skills and drops the category label.
    const withoutLabel = line.replace(/^[^:,]{2,30}:\s*(?=.*[,;|•])/, '')
    // Commas inside brackets belong to one skill: "Authentication (JWT, OAuth 2.0)".
    const guarded = withoutLabel.replace(/\([^)]*\)/g, group => group.replace(/,/g, '\u0001').replace(/;/g, '\u0002').replace(/\s{2,}/g, ' '))
    guarded
      .split(/[,;|•·●▪]|\s{2,}|\s\/\s/)
      .map(part => part.replace(/\u0001/g, ',').replace(/\u0002/g, ';'))
      .forEach(add)
  }

  // Resumes without a skills section still mention tools in their experience.
  if (found.size === 0) findCatalogSkills(fullText).forEach(add)

  return Array.from(found.values()).slice(0, 120).map(name => ({ id: createId(), name, level: 0 }))
}

function extractLanguages(lines: string[]): Language[] {
  return lines
    .flatMap(line => line.split(/[,;|•·●▪]/))
    .map(part => stripBullet(part))
    .filter(Boolean)
    .map(part => {
      const match = part.match(/^([A-Za-z][A-Za-z\s.'-]*?)\s*(?:[(:–-]\s*([^)]+)\)?)?$/)
      return { id: createId(), name: (match?.[1] ?? part).trim(), level: (match?.[2] ?? '').trim() }
    })
    .filter(language => language.name.length > 1 && language.name.length <= 30)
    .slice(0, 12)
}

function extractCertifications(lines: string[]): Certification[] {
  const certifications: Certification[] = []

  for (const rawLine of lines) {
    const line = stripBullet(rawLine)
    const date = line.match(DATE_RANGE)?.[0] ?? line.match(DATE_SINGLE)?.[0] ?? ''
    const rest = (date ? line.replace(date, ' ') : line).replace(/^[\s,|•·–—()-]+|[\s,|•·–—()-]+$/g, '')

    if (!rest && date && certifications.length) {
      certifications[certifications.length - 1].date ||= date
    } else if (rest) {
      const [name = '', ...issuer] = splitParts(rest)
      certifications.push({ id: createId(), name, issuer: issuer.join(', '), date })
    }
  }
  return certifications.slice(0, 20)
}

function extractProjects(lines: string[]): Project[] {
  const drafts: Array<{ name: string; link: string; details: string[] }> = []

  for (const line of lines) {
    const link = line.match(URL_PATTERN)?.[0] ?? ''
    const label = link ? line.replace(link, ' ') : line
    // Project names are often plain ("Open design tokens"), so the first line of the section is a name, and later
    // names are recognised by looking like a title or by carrying a link.
    // "Weather Watch: Real-Time Dashboard | TypeScript, React.js, Next.js, REST APIs": only the part before the bar is the name.
    const head = splitParts(label)[0] ?? label
    const nameLike = !isBullet(line) && !isProse(head) && wordCount(head) <= 10 && label.length <= 140
    const startsEntry = nameLike && (drafts.length === 0 || (drafts[drafts.length - 1].details.length > 0 && (isHeaderLike(label) || Boolean(link))))

    if (startsEntry) {
      const [name = '', ...rest] = splitParts(link ? line.replace(link, ' ') : line)
      drafts.push({ name, link, details: rest.length ? [rest.join(', ')] : [] })
    } else if (drafts.length) {
      const draft = drafts[drafts.length - 1]
      if (link && !draft.link) draft.link = link
      pushDetail(draft.details, line)
    }
  }
  return drafts.slice(0, 15).map(draft => ({ id: createId(), name: draft.name, link: draft.link, details: draft.details.join('\n') }))
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Last resort when no name line was read (a picture-only PDF can lose a name set in big type):
 * "linkedin.com/in/tahseen-fathima" or "tahseen-fathima.vercel.app" still spells it.
 */
function nameFromHandles(contact: Contact): string {
  const slugs = [contact.linkedin.match(/\/(?:in|pub)\/([\w%.-]+)/i)?.[1], contact.website.replace(/^https?:\/\//i, '').split(/[./]/)[0]]
  for (const slug of slugs) {
    const parts = (slug ?? '').split(/[-_.]/).filter(part => !/\d/.test(part))
    if (parts.length >= 2 && parts.length <= 3 && parts.every(part => /^[a-z]{2,}$/i.test(part))) {
      return parts.map(part => part[0].toUpperCase() + part.slice(1).toLowerCase()).join(' ')
    }
  }
  return ''
}

export function parseResumeText(text: string): ParseResult {
  const lines = prepareLines(text)
  const { sections, others } = detectSections(lines)
  const identity = extractIdentity(sections.header)
  const { title, leftovers } = identity
  const contact = extractContact([...sections.header, ...sections.contact], text)
  const name = identity.name || nameFromHandles(contact)

  // A paragraph in the header with no "Summary" heading is almost always the summary.
  const summaryLines = sections.summary.length ? sections.summary : leftovers
  const experiences = extractExperiences(sections.experience)
  const education = extractEducation(sections.education)

  const warnings: string[] = []
  if (!name) warnings.push('We could not find your name.')
  if (!experiences.length && sections.experience.length) {
    warnings.push('We found an experience section but could not split it into roles. Add your roles in the next steps.')
  }
  if (!experiences.length && !sections.experience.length) warnings.push('No work experience section was found.')

  return {
    parsed: {
      name: name === name.toUpperCase() ? name.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, lead, ch) => lead + ch.toUpperCase()) : name,
      title: unglue(title),
      summary: summaryLines.join(' ').replace(/\s{2,}/g, ' ').trim(),
      contact,
      experiences,
      education,
      skills: extractSkills(sections.skills, text),
      projects: extractProjects(sections.projects),
      certifications: extractCertifications(sections.certifications),
      languages: extractLanguages(sections.languages),
      extraSections: others
        .filter(section => section.lines.length > 0 && !/^declaration$/i.test(section.title))
        .map(section => ({ id: createId(), title: section.title, details: section.lines.map(stripBullet).join('\n') }))
    },
    warnings
  }
}

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export async function extractTextFromFile(buffer: Buffer, mimeType: string, filename: string): Promise<string> {
  const ext = filename.split('.').pop()?.toLowerCase()

  if (mimeType === 'application/pdf' || ext === 'pdf') {
    // Import the library file directly: the package's index.js runs a debug routine that
    // reads a missing test PDF whenever it is loaded through a bundler.
    const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default
    // Text is rebuilt from word positions (see pdfLayout.ts) instead of the file's drawing order.
    const renderPage = async (page: {
      getTextContent: (options: object) => Promise<{ items: PdfTextItem[] }>
      getViewport: (scale: number) => { width: number }
    }) => {
      const content = await page.getTextContent({ normalizeWhitespace: false, disableCombineTextItems: true })
      return layoutPageText(content.items, page.getViewport(1).width)
    }
    return (await pdfParse(buffer, { pagerender: renderPage as never })).text
  }

  if (mimeType === DOCX_MIME || ext === 'docx') {
    const mammoth = await import('mammoth')
    return (await mammoth.extractRawText({ buffer })).value
  }

  return buffer.toString('utf-8')
}
