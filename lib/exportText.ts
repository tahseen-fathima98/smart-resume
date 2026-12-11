import { contactItems, toBullets } from './resumeData'
import { STANDARD_TITLES } from './customLayout'
import type { ResumeData } from './types'

/**
 * A plain-text copy of the resume: the safest format for applications that ask you to paste your
 * resume into a form. Standard headings, one item per line, no formatting to lose.
 */
export function resumeToPlainText(resume: ResumeData): string {
  const out: string[] = []
  const heading = (title: string) => out.push('', title.toUpperCase(), '='.repeat(Math.min(title.length, 40)))
  const bullets = (text: string) => toBullets(text).forEach(line => out.push(`- ${line.replace(/\*\*/g, '')}`))

  out.push(resume.name || 'Your Name')
  if (resume.title) out.push(resume.title)
  const contact = contactItems(resume.contact)
  if (contact.length) out.push(contact.join(' | '))

  if (resume.summary) {
    heading(STANDARD_TITLES.summary)
    out.push(resume.summary)
  }

  if (resume.experiences.length) {
    heading(STANDARD_TITLES.experience)
    resume.experiences.forEach((exp, index) => {
      if (index) out.push('')
      out.push([exp.role, exp.company].filter(Boolean).join(', ') + (exp.date ? ` (${exp.date})` : ''))
      bullets(exp.details)
    })
  }

  if (resume.projects.length) {
    heading(STANDARD_TITLES.projects)
    resume.projects.forEach((project, index) => {
      if (index) out.push('')
      out.push([project.name, project.link].filter(Boolean).join(' | '))
      bullets(project.details)
    })
  }

  if (resume.education.length) {
    heading(STANDARD_TITLES.education)
    resume.education.forEach(edu => out.push([edu.degree, edu.school].filter(Boolean).join(', ') + (edu.date ? ` (${edu.date})` : '')))
  }

  if (resume.certifications.length) {
    heading(STANDARD_TITLES.certifications)
    resume.certifications.forEach(cert => out.push([cert.name, cert.issuer].filter(Boolean).join(', ') + (cert.date ? ` (${cert.date})` : '')))
  }

  if (resume.skills.length) {
    heading(STANDARD_TITLES.skills)
    out.push(resume.skills.map(skill => skill.name).join(', '))
  }

  if (resume.languages.length) {
    heading(STANDARD_TITLES.languages)
    out.push(resume.languages.map(language => (language.level ? `${language.name} (${language.level})` : language.name)).join(', '))
  }

  for (const extra of resume.extraSections) {
    if (!extra.details.trim()) continue
    heading(extra.title || 'Additional information')
    bullets(extra.details)
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}

/**
 * A Markdown copy, for pasting into GitHub, Notion, Obsidian or a personal site. Same content as the plain-text copy,
 * with headings and bullet lists.
 */
export function resumeToMarkdown(resume: ResumeData): string {
  const out: string[] = []
  const heading = (title: string) => out.push('', `## ${title}`, '')
  const bullets = (text: string) => toBullets(text).forEach(line => out.push(`- ${line}`)) // **bold** is already Markdown

  out.push(`# ${resume.name || 'Your Name'}`)
  if (resume.title) out.push('', `**${resume.title}**`)
  const contact = contactItems(resume.contact)
  if (contact.length) out.push('', contact.join(' · '))

  if (resume.summary) {
    heading(STANDARD_TITLES.summary)
    out.push(resume.summary)
  }

  if (resume.experiences.length) {
    heading(STANDARD_TITLES.experience)
    resume.experiences.forEach(exp => {
      out.push(`### ${[exp.role, exp.company].filter(Boolean).join(' · ')}${exp.date ? ` (${exp.date})` : ''}`, '')
      bullets(exp.details)
      out.push('')
    })
  }

  if (resume.projects.length) {
    heading(STANDARD_TITLES.projects)
    resume.projects.forEach(project => {
      out.push(`### ${project.link ? `[${project.name}](${/^https?:\/\//i.test(project.link) ? project.link : `https://${project.link}`})` : project.name}`, '')
      bullets(project.details)
      out.push('')
    })
  }

  if (resume.education.length) {
    heading(STANDARD_TITLES.education)
    resume.education.forEach(edu => out.push(`- **${edu.degree}**${edu.school ? `, ${edu.school}` : ''}${edu.date ? ` (${edu.date})` : ''}`))
  }

  if (resume.certifications.length) {
    heading(STANDARD_TITLES.certifications)
    resume.certifications.forEach(cert => out.push(`- ${[cert.name, cert.issuer].filter(Boolean).join(', ')}${cert.date ? ` (${cert.date})` : ''}`))
  }

  if (resume.skills.length) {
    heading(STANDARD_TITLES.skills)
    out.push(resume.skills.map(skill => skill.name).join(', '))
  }

  if (resume.languages.length) {
    heading(STANDARD_TITLES.languages)
    out.push(resume.languages.map(language => (language.level ? `${language.name} (${language.level})` : language.name)).join(', '))
  }

  for (const extra of resume.extraSections) {
    if (!extra.details.trim()) continue
    heading(extra.title || 'Additional information')
    bullets(extra.details)
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n'
}
