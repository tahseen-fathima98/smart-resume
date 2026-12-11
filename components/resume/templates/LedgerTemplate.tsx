import { formatDateRange } from '@/lib/resumeData'
import { CertificationsSection, Details, displayName, displayTitle, ExtraSectionsBlock, LanguagesSection, ProjectsSection, type TemplateProps } from '../parts'
import type { Contact } from '@/lib/types'

/** Numbered with a CSS counter (see .ledger in globals.css), so shared sections are numbered too. */
function Heading({ children }: { children: string }) {
  return <h2 className="ledger-h mb-4 flex items-baseline gap-3 border-t-2 border-gray-900 pt-2 text-[12px] font-bold uppercase tracking-[0.14em] text-gray-900">{children}</h2>
}

function contactCells(contact: Contact) {
  return [
    { label: 'Email', value: contact.email },
    { label: 'Phone', value: contact.phone },
    { label: 'Location', value: contact.location },
    { label: 'LinkedIn', value: contact.linkedin },
    { label: 'Web', value: contact.website },
    ...contact.links.map(value => ({ label: 'Link', value }))
  ].filter(cell => cell.value)
}

/** Swiss and typographic: an oversized name, a labelled contact grid, numbered sections and a ledger column for dates. */
export default function LedgerTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume
  const cells = contactCells(contact)

  return (
    <div className="ledger r-frag px-[16mm] py-[15mm] text-[13px] leading-relaxed text-gray-700">
      <header className="mb-8">
        <h1 className="text-[40px] font-bold leading-[0.98] tracking-[-0.02em] text-gray-900">
          {displayName(resume)}
          <span className="text-[color:var(--r-accent)]">.</span>
        </h1>
        <p className="mt-2.5 text-[15px] text-gray-500">{displayTitle(resume)}</p>
        {cells.length > 0 && (
          <dl className="mt-5 grid grid-cols-3 gap-x-6 gap-y-2.5 border-t border-gray-300 pt-3">
            {cells.map(cell => (
              <div key={cell.label + cell.value} className="min-w-0">
                <dt className="text-[9px] font-semibold uppercase tracking-[0.2em] text-gray-400">{cell.label}</dt>
                <dd className="break-all text-[11.5px] text-gray-800">{cell.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </header>

      {summary && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Profile</Heading>
          <p className="text-[13.5px]">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-7">
          <Heading>Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <div key={exp.id} className="grid break-inside-avoid gap-4" style={{ gridTemplateColumns: '30mm 1fr' }}>
                <p className="pt-[2px] text-[11.5px] tabular-nums text-gray-500">{formatDateRange(exp.date)}</p>
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-semibold text-gray-900">{exp.role}</h3>
                  {exp.company && <p className="text-[12.5px] text-[color:var(--r-strong)]">{exp.company}</p>}
                  <Details text={exp.details} className="mt-1.5" />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-7" />

      {education.length > 0 && (
        <section className="mb-7">
          <Heading>Education</Heading>
          <div className="space-y-2">
            {education.map(edu => (
              <div key={edu.id} className="grid break-inside-avoid gap-4" style={{ gridTemplateColumns: '30mm 1fr' }}>
                <p className="pt-[2px] text-[11.5px] tabular-nums text-gray-500">{formatDateRange(edu.date)}</p>
                <p>
                  <span className="font-semibold text-gray-900">{edu.degree}</span>
                  {edu.school && <span className="block text-[12.5px] text-gray-600">{edu.school}</span>}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Skills</Heading>
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1 text-[12.5px] text-gray-800">
            {skills.map(skill => (
              <li key={skill.id} className="border-b border-dotted border-gray-300 pb-1">{skill.name}</li>
            ))}
          </ul>
        </section>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-7" />
      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-7" />
      <LanguagesSection items={resume.languages} Heading={Heading} />
    </div>
  )
}
