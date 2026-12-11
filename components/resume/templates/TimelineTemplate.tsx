import { formatDateRange } from '@/lib/resumeData'
import {
  CertificationsSection,
  ContactRow,
  Details,
  displayName,
  displayTitle,
  ExtraSectionsBlock,
  LanguagesSection,
  ProjectsSection,
  type TemplateProps
} from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 text-[12px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">
      <span className="h-2.5 w-2.5 rounded-sm bg-[var(--r-accent)]" />
      {children}
    </h2>
  )
}

/** A clean header, then experience and education on a vertical accent timeline with the dates above each step. */
export default function TimelineTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[16mm] py-[15mm] text-[13px] text-gray-700">
      <header className="mb-7 border-b border-gray-200 pb-6">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight text-gray-900">{displayName(resume)}</h1>
        <p className="mt-1 text-[15px] font-medium text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
        <ContactRow contact={contact} className="mt-3.5 text-[11.5px] text-gray-600" iconClassName="text-[color:var(--r-accent)]" />
      </header>

      {summary && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Profile</Heading>
          <p className="leading-relaxed">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-7">
          <Heading>Experience</Heading>
          <ol className="ml-[1.2mm] border-l-2 border-[color:var(--r-line)]">
            {experiences.map(exp => (
              <li key={exp.id} className="relative break-inside-avoid pb-5 pl-6 last:pb-1">
                <span className="absolute -left-[7px] top-[3px] h-3 w-3 rounded-full border-2 border-white bg-[var(--r-accent)]" />
                {exp.date && <p className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--r-accent)]">{formatDateRange(exp.date)}</p>}
                <h3 className="mt-0.5 text-[14px] font-semibold text-gray-900">{exp.role}</h3>
                {exp.company && <p className="text-[13px] text-gray-600">{exp.company}</p>}
                <Details text={exp.details} className="mt-1.5 leading-relaxed" />
              </li>
            ))}
          </ol>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-7" />

      {education.length > 0 && (
        <section className="mb-7">
          <Heading>Education</Heading>
          <ol className="ml-[1.2mm] border-l-2 border-[color:var(--r-line)]">
            {education.map(edu => (
              <li key={edu.id} className="relative break-inside-avoid pb-3.5 pl-6 last:pb-1">
                <span className="absolute -left-[7px] top-[3px] h-3 w-3 rounded-full border-2 border-white bg-[var(--r-accent)]" />
                {edu.date && <p className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--r-accent)]">{formatDateRange(edu.date)}</p>}
                <h3 className="mt-0.5 text-[13.5px] font-semibold text-gray-900">{edu.degree}</h3>
                {edu.school && <p className="text-[12.5px] text-gray-600">{edu.school}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Skills</Heading>
          <ul className="flex flex-wrap gap-1.5">
            {skills.map(skill => (
              <li key={skill.id} className="rounded-full bg-[var(--r-soft)] px-2.5 py-0.5 text-[12px] text-[color:var(--r-strong)]">{skill.name}</li>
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
