import { hasPlaceholder } from './ai'
import { toBullets } from './resumeData'
import { findCatalogSkills, mentionsTerm } from './skillsCatalog'
import type { ResumeData } from './types'

// ---------------------------------------------------------------------------
// Resume checklist
// ---------------------------------------------------------------------------

export type Check = {
  id: string
  label: string
  hint: string
  passed: boolean
  group: 'Parsing' | 'Content' | 'Impact'
}

export type AtsReport = {
  /** 0-100 share of checks that pass. */
  score: number
  checks: Check[]
  wordCount: number
}

const STRONG_VERBS = new Set(
  `achieved administered analyzed architected automated built championed coached collaborated completed configured consolidated coordinated created
  cut decreased delivered deployed designed developed directed drove eliminated enabled engineered established evaluated executed expanded facilitated
  generated grew guided identified implemented improved increased initiated integrated introduced launched led maintained managed mentored migrated
  modernized negotiated optimized orchestrated organized owned partnered planned produced programmed reduced refactored released researched resolved
  restructured saved scaled secured shipped simplified solved spearheaded standardized streamlined strengthened supervised trained transformed upgraded wrote`.split(/\s+/)
)

const WEAK_OPENERS = /^(responsible for|duties (included|include)|worked (on|with)|helped|assisted (with|in)|involved in|tasked with|in charge of|participated in)\b/i
const PRONOUNS = /\b(i|my|me|myself)\b/i

const hasMetric = (line: string) => /\d|%|\$/.test(line)

type DateStyle = 'month-year' | 'year' | 'numeric' | 'none'
const dateStyle = (value: string): DateStyle => {
  if (!value.trim()) return 'none'
  if (/[a-z]{3,}/i.test(value.replace(/present|current|now/gi, ''))) return 'month-year'
  if (/\d{1,2}\/\d{4}/.test(value)) return 'numeric'
  return 'year'
}

export function resumeToText(resume: ResumeData): string {
  const { contact } = resume
  return [
    resume.name,
    resume.title,
    resume.summary,
    Object.values(contact).join(' '),
    ...resume.experiences.flatMap(e => [e.role, e.company, e.details]),
    ...resume.education.flatMap(e => [e.degree, e.school]),
    ...resume.skills.map(s => s.name),
    ...resume.projects.flatMap(p => [p.name, p.details]),
    ...resume.certifications.flatMap(c => [c.name, c.issuer]),
    ...resume.languages.map(l => l.name),
    ...resume.extraSections.flatMap(section => [section.title, section.details])
  ].join('\n')
}

export function getAtsReport(resume: ResumeData): AtsReport {
  const { name, title, summary, contact, experiences, education, skills } = resume
  const bullets = experiences.flatMap(e => toBullets(e.details))
  const wordCount = resumeToText(resume).split(/\s+/).filter(Boolean).length
  const jobDates = experiences.map(e => e.date).filter(Boolean)
  const schoolDates = education.map(e => e.date).filter(Boolean)
  // Jobs and degrees are judged separately: "Jan 2020" next to a bare graduation year is normal.
  const consistent = (dates: string[]) => new Set(dates.map(dateStyle)).size <= 1
  const firstWords = bullets.map(b => b.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, ''))
  const startsWithVerb = firstWords.filter(word => STRONG_VERBS.has(word)).length

  const checks: Check[] = [
    {
      id: 'identity',
      group: 'Parsing',
      label: 'Name and professional title',
      hint: 'Recruiters and parsers read these first. Add both.',
      passed: Boolean(name.trim() && title.trim())
    },
    {
      id: 'contact',
      group: 'Parsing',
      label: 'Email and phone number',
      hint: 'Add both so recruiters can reach you.',
      passed: Boolean(contact.email.trim() && contact.phone.trim())
    },
    {
      id: 'location',
      group: 'Parsing',
      label: 'City or region',
      hint: 'Many systems filter candidates by location. Add yours, or "Remote".',
      passed: Boolean(contact.location.trim())
    },
    {
      id: 'links',
      group: 'Parsing',
      label: 'LinkedIn or portfolio link',
      hint: 'Link to your LinkedIn profile or portfolio so recruiters can verify your work.',
      passed: Boolean(contact.linkedin.trim() || contact.website.trim())
    },
    {
      id: 'role-fields',
      group: 'Parsing',
      label: 'Role, company and dates on every job',
      hint: 'Parsers build your work history from these three fields. Fill in the gaps.',
      passed: experiences.length > 0 && experiences.every(e => e.role.trim() && e.company.trim() && e.date.trim())
    },
    {
      id: 'date-format',
      group: 'Parsing',
      label: 'Consistent date format',
      hint: 'Use the same style everywhere, for example "Jan 2022 - Present".',
      passed: jobDates.length + schoolDates.length > 0 && consistent(jobDates) && consistent(schoolDates)
    },
    {
      id: 'summary',
      group: 'Content',
      label: 'Summary of 2-4 sentences',
      hint: 'Aim for 150 to 600 characters that sum up your strengths and goals.',
      passed: summary.trim().length >= 150 && summary.trim().length <= 600
    },
    {
      id: 'experience',
      group: 'Content',
      label: 'Work experience listed',
      hint: 'Add your most recent roles, newest first.',
      passed: experiences.length > 0
    },
    {
      id: 'bullets',
      group: 'Content',
      label: 'Two or more achievements per role',
      hint: 'Write one achievement per line. Two to five per role works well.',
      passed: experiences.length > 0 && experiences.every(e => toBullets(e.details).length >= 2)
    },
    {
      id: 'education',
      group: 'Content',
      label: 'Education',
      hint: 'List your highest degree or most relevant training.',
      passed: education.length > 0
    },
    {
      id: 'skills',
      group: 'Content',
      label: 'Six or more skills',
      hint: 'Include the tools and abilities named in the jobs you want.',
      passed: skills.length >= 6
    },
    {
      id: 'length',
      group: 'Content',
      label: wordCount < 250 ? 'Enough detail (250+ words)' : 'Concise length (under 800 words)',
      hint: wordCount < 250 ? 'Your resume is thin. Add achievements and skills.' : 'Aim for one or two pages. Trim older or less relevant roles.',
      passed: wordCount >= 250 && wordCount <= 800
    },
    {
      id: 'verbs',
      group: 'Impact',
      label: 'Achievements start with action verbs',
      hint: 'Open lines with verbs like "Led", "Built", "Reduced" or "Launched".',
      passed: bullets.length > 0 && startsWithVerb / bullets.length >= 0.6
    },
    {
      id: 'weak',
      group: 'Impact',
      label: 'No weak phrases',
      hint: 'Replace "Responsible for" and "Worked on" with what you actually achieved.',
      passed: bullets.length > 0 && !bullets.some(b => WEAK_OPENERS.test(b))
    },
    {
      id: 'metrics',
      group: 'Impact',
      label: 'Measurable results',
      hint: 'Add numbers to at least a third of your achievements: percentages, money, team size, time saved.',
      passed: bullets.length > 0 && bullets.filter(hasMetric).length / bullets.length >= 0.33
    },
    {
      id: 'placeholders',
      group: 'Impact',
      label: 'No unfilled [number] placeholders',
      hint: 'AI suggestions can leave placeholders like [number] where a real figure belongs. Replace each with your own number, or delete it.',
      passed: !hasPlaceholder(resumeToText(resume))
    },
    {
      id: 'pronouns',
      group: 'Impact',
      label: 'No first-person pronouns',
      hint: 'Resumes read better without "I" and "my". Start with the action instead.',
      passed: !PRONOUNS.test([summary, ...bullets].join('\n'))
    }
  ]

  return { score: Math.round((checks.filter(c => c.passed).length / checks.length) * 100), checks, wordCount }
}

// ---------------------------------------------------------------------------
// Job description matching
// ---------------------------------------------------------------------------

export type JobMatch = {
  /** 0-100 share of job keywords found in the resume. */
  score: number
  matched: string[]
  missing: string[]
}

const STOP_WORDS = new Set(
  `a about above after again all also an and any are as at be because been before being below between both but by can could did do does doing down during each
  few for from further had has have having he her here hers him his how i if in into is it its just may me more most must my no nor not of off on once only or
  other our out over own same she should so some such than that the their them then there these they this those through to too under until up us very was we
  were what when where which while who whom why will with would you your yours`.split(/\s+/)
)

const GENERIC_WORDS = new Set(
  `ability able across additional applicants apply benefits candidate candidates collaborate company culture daily day degree demonstrated description
  duties employer employment environment equal excellent experience experienced expected fast following full global great growing help ideal include
  includes including industry join knowledge looking love meet need needs new offer opportunity part plus position preferred provide qualifications
  required requirements responsibilities responsible role salary seeking skills strong successful support take team teams time understanding use using
  well within without work working year years location remote hybrid office role roles hiring job`.split(/\s+/)
)

/** Collapses word variants ("manager", "managing", "management") to one comparable stem. */
function stem(word: string): string {
  const base = word.replace(/(ations?|ments?|ings?|ions?|ers?|ors?|ed|es|ly|s)$/, '')
  return (base.length >= 3 ? base : word).slice(0, 5)
}

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z][a-z0-9+#.]*[a-z0-9+#]|[a-z]/g) ?? []
}

function extractKeywords(jobDescription: string): string[] {
  const byStem = new Map<string, { word: string; count: number }>()

  for (const word of words(jobDescription)) {
    if (word.length < 3 || STOP_WORDS.has(word) || GENERIC_WORDS.has(word)) continue
    const key = stem(word)
    const entry = byStem.get(key)
    if (entry) entry.count++
    else byStem.set(key, { word, count: 1 })
  }

  const frequent = Array.from(byStem.values())
    .filter(entry => entry.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, 18)
    .map(entry => entry.word)

  // Known tools and skills count even when mentioned once, and keep their proper spelling.
  const catalog = findCatalogSkills(jobDescription)
  const catalogStems = new Set(catalog.flatMap(skill => words(skill).map(stem)))
  const extra = frequent.filter(word => !catalogStems.has(stem(word)))

  return [...catalog, ...extra].slice(0, 30)
}

export function matchJobDescription(resume: ResumeData, jobDescription: string): JobMatch | null {
  if (jobDescription.trim().length < 40) return null

  const keywords = extractKeywords(jobDescription)
  if (keywords.length === 0) return null

  const resumeText = resumeToText(resume)
  const resumeStems = new Set(words(resumeText).map(stem))

  const isMatch = (keyword: string) =>
    mentionsTerm(resumeText, keyword) || words(keyword).every(part => resumeStems.has(stem(part)))

  const matched = keywords.filter(isMatch)
  const missing = keywords.filter(keyword => !isMatch(keyword))
  return { score: Math.round((matched.length / keywords.length) * 100), matched, missing }
}
