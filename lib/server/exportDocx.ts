import { AlignmentType, BorderStyle, Document, LevelFormat, Packer, Paragraph, TabStopType, TextRun } from 'docx'
import { STANDARD_TITLES } from '../customLayout'
import { contactItems, formatDateRange, toBullets } from '../resumeData'
import { getTemplate } from '../templates'
import type { ResumeData } from '../types'

// Sizes in twips (1/20 pt), the unit Word uses for page geometry.
const PAGE_TWIPS = { a4: { width: 11906, height: 16838 }, letter: { width: 12240, height: 15840 } } as const
const MARGIN = 1000
const FONT = 'Calibri'

const hex = (color: string) => color.replace('#', '').toUpperCase()

/** Splits "plain **bold** plain" into runs, so inline bold survives the export. */
function runs(text: string, options: { size?: number; color?: string; bold?: boolean } = {}): TextRun[] {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map(part => {
      const bold = part.startsWith('**') && part.endsWith('**') && part.length > 4
      return new TextRun({ text: bold ? part.slice(2, -2) : part, bold: bold || options.bold, size: options.size, color: options.color, font: FONT })
    })
}

/**
 * A Word version of the resume. It is deliberately a single, plain column in standard order with
 * real headings and real bullets, so it parses cleanly and can be edited freely in Word.
 */
export async function resumeToDocx(resume: ResumeData): Promise<Buffer> {
  const page = PAGE_TWIPS[resume.design.pageSize] ?? PAGE_TWIPS.a4
  const usableWidth = page.width - MARGIN * 2
  const accent = hex(resume.design.accent || getTemplate(resume.template).defaultAccent)

  const body: Paragraph[] = []

  const heading = (title: string) =>
    body.push(
      new Paragraph({
        spacing: { before: 260, after: 100 },
        keepNext: true,
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: accent, space: 2 } },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 21, color: accent, font: FONT, characterSpacing: 20 })]
      })
    )

  /** A line with text on the left and a date flush right. */
  const dated = (left: Array<{ text: string; bold?: boolean }>, date: string) =>
    body.push(
      new Paragraph({
        spacing: { before: 100, after: 20 },
        keepNext: true,
        tabStops: [{ type: TabStopType.RIGHT, position: usableWidth }],
        children: [
          ...left.map(part => new TextRun({ text: part.text, bold: part.bold, size: 21, font: FONT })),
          ...(date ? [new TextRun({ text: `\t${formatDateRange(date)}`, size: 19, color: '555555', font: FONT })] : [])
        ]
      })
    )

  const bullets = (text: string) =>
    toBullets(text).forEach(line =>
      body.push(new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 30 }, children: runs(line, { size: 20 }) }))
    )

  // Header
  body.push(new Paragraph({ spacing: { after: 20 }, children: [new TextRun({ text: resume.name || 'Your Name', bold: true, size: 48, font: FONT })] }))
  if (resume.title) body.push(new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: resume.title, size: 26, color: accent, font: FONT })] }))
  const contact = contactItems(resume.contact)
  if (contact.length) body.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: contact.join('  |  '), size: 19, color: '444444', font: FONT })] }))

  if (resume.summary) {
    heading(STANDARD_TITLES.summary)
    body.push(new Paragraph({ spacing: { after: 40 }, children: runs(resume.summary, { size: 20 }) }))
  }

  if (resume.experiences.length) {
    heading(STANDARD_TITLES.experience)
    resume.experiences.forEach(exp => {
      dated([{ text: exp.role, bold: true }, ...(exp.company ? [{ text: `, ${exp.company}` }] : [])], exp.date)
      bullets(exp.details)
    })
  }

  if (resume.projects.length) {
    heading(STANDARD_TITLES.projects)
    resume.projects.forEach(project => {
      dated([{ text: project.name, bold: true }], project.link)
      bullets(project.details)
    })
  }

  if (resume.education.length) {
    heading(STANDARD_TITLES.education)
    resume.education.forEach(edu => dated([{ text: edu.degree, bold: true }, ...(edu.school ? [{ text: `, ${edu.school}` }] : [])], edu.date))
  }

  if (resume.certifications.length) {
    heading(STANDARD_TITLES.certifications)
    resume.certifications.forEach(cert => dated([{ text: cert.name, bold: true }, ...(cert.issuer ? [{ text: `, ${cert.issuer}` }] : [])], cert.date))
  }

  if (resume.skills.length) {
    heading(STANDARD_TITLES.skills)
    body.push(new Paragraph({ spacing: { after: 40 }, children: runs(resume.skills.map(skill => skill.name).join('  •  '), { size: 20 }) }))
  }

  if (resume.languages.length) {
    heading(STANDARD_TITLES.languages)
    body.push(
      new Paragraph({ spacing: { after: 40 }, children: runs(resume.languages.map(language => (language.level ? `${language.name} (${language.level})` : language.name)).join('  •  '), { size: 20 }) })
    )
  }

  for (const extra of resume.extraSections) {
    if (!extra.details.trim()) continue
    heading(extra.title || 'Additional information')
    bullets(extra.details)
  }

  const document = new Document({
    creator: resume.name || 'Resumyth',
    title: `${resume.name || 'Resume'} - Resume`,
    numbering: {
      config: [
        {
          reference: 'bullets',
          levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }]
        }
      ]
    },
    sections: [{ properties: { page: { size: page, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } }, children: body }]
  })

  return Packer.toBuffer(document)
}
