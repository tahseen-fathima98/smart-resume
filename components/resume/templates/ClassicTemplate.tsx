import { formatDateRange } from '@/lib/resumeData'
import { ContactRow, Details, displayName, displayTitle, ExtraSectionsBlock, join, type TemplateProps } from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-3 border-b border-gray-300 pb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-accent)]">
      {children}
    </h2>
  )
}

/** A dated entry: the date sits in a narrow left column, the content on the right. */
function Row({ date, children }: { date?: string; children: React.ReactNode }) {
  return (
    <div className="grid break-inside-avoid gap-4" style={{ gridTemplateColumns: '24% 1fr' }}>
      <p className="pt-0.5 text-[11.5px] leading-snug text-gray-500">{date && formatDateRange(date)}</p>
      <div>{children}</div>
    </div>
  )
}

/** Classic corporate layout: centered serif name, double rule, and dates in a left column. */
export default function ClassicTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills, projects, certifications, languages, extraSections } = resume

  return (
    <div className="r-frag px-[16mm] py-[14mm]">
      <header className="mb-7 text-center">
        <h1 className="font-display text-[34px] font-bold leading-tight tracking-tight text-gray-900">{displayName(resume)}</h1>
        <p className="mt-1.5 text-[11.5px] font-semibold uppercase tracking-[0.24em] text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
        <ContactRow contact={contact} className="mt-3 justify-center text-[11.5px] text-gray-600" iconClassName="text-[color:var(--r-accent)]" />
        <div className="mt-5 border-t-2 border-[color:var(--r-accent)]" />
        <div className="mt-[3px] border-t border-gray-300" />
      </header>

      {summary && (
        <section className="mb-6 break-inside-avoid">
          <Heading>Profile</Heading>
          <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-6">
          <Heading>Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <Row key={exp.id} date={exp.date}>
                <h3 className="text-[13.5px] font-bold text-gray-900">{exp.role}</h3>
                {exp.company && <p className="text-[13px] italic text-gray-600">{exp.company}</p>}
                <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
              </Row>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="mb-6">
          <Heading>Projects</Heading>
          <div className="space-y-3.5">
            {projects.map(project => (
              <Row key={project.id} date={project.link}>
                <h3 className="text-[13.5px] font-bold text-gray-900">{project.name}</h3>
                <Details text={project.details} className="mt-1 text-[13px] leading-relaxed text-gray-700" />
              </Row>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="mb-6">
          <Heading>Education</Heading>
          <div className="space-y-3">
            {education.map(edu => (
              <Row key={edu.id} date={edu.date}>
                <h3 className="text-[13.5px] font-bold text-gray-900">{edu.degree}</h3>
                {edu.school && <p className="text-[13px] italic text-gray-600">{edu.school}</p>}
              </Row>
            ))}
          </div>
        </section>
      )}

      {certifications.length > 0 && (
        <section className="mb-6">
          <Heading>Certifications</Heading>
          <div className="space-y-2.5">
            {certifications.map(cert => (
              <Row key={cert.id} date={cert.date}>
                <h3 className="text-[13px] font-semibold text-gray-900">{cert.name}</h3>
                {cert.issuer && <p className="text-xs italic text-gray-600">{cert.issuer}</p>}
              </Row>
            ))}
          </div>
        </section>
      )}

      <ExtraSectionsBlock items={extraSections} Heading={Heading} />

      {skills.length > 0 && (
        <section className="mb-6 break-inside-avoid">
          <Heading>Skills</Heading>
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1 text-[13px] text-gray-700">
            {skills.map(skill => (
              <li key={skill.id} className="flex items-center gap-2">
                <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--r-accent)]" />
                {skill.name}
              </li>
            ))}
          </ul>
        </section>
      )}

      {languages.length > 0 && (
        <section className="break-inside-avoid">
          <Heading>Languages</Heading>
          <p className="text-[13px] text-gray-700">{join(languages.map(l => (l.level ? `${l.name} (${l.level})` : l.name)), '   ·   ')}</p>
        </section>
      )}
    </div>
  )
}
