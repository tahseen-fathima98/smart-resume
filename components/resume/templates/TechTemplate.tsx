import {
  CertificationsSection,
  ContactRow,
  Details,
  displayName,
  displayTitle,
  Entry,
  ExtraSectionsBlock,
  join,
  LanguagesSection,
  ProjectsSection,
  type TemplateProps
} from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-3 font-mono text-[11.5px] font-bold tracking-wide text-[color:var(--r-accent)]">
      <span className="opacity-50">## </span>
      {children.toLowerCase()}
    </h2>
  )
}

/** A full-height accent strip, monospace headings, tag skills and a left rule per role. Made for engineers. */
export default function TechTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div>
      <div className="absolute inset-y-0 left-0 w-[5mm] bg-[var(--r-accent)]" />

      <div className="r-frag relative py-[14mm] pl-[20mm] pr-[16mm]">
        <header className="mb-7 border-b border-gray-200 pb-5">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight text-gray-900">{displayName(resume)}</h1>
          <p className="mt-1.5 font-mono text-[13px] text-[color:var(--r-accent)]">
            <span className="opacity-50">&gt; </span>
            {displayTitle(resume)}
          </p>
          <ContactRow contact={contact} className="mt-3 font-mono text-[11px] text-gray-600" iconClassName="text-[color:var(--r-accent)]" />
        </header>

        {summary && (
          <section className="mb-6 break-inside-avoid">
            <Heading>Summary</Heading>
            <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
          </section>
        )}

        {experiences.length > 0 && (
          <section className="mb-6">
            <Heading>Experience</Heading>
            <div className="space-y-4">
              {experiences.map(exp => (
                <Entry
                  key={exp.id}
                  title={exp.role}
                  meta={exp.date}
                  sub={exp.company}
                  className="border-l-2 border-[color:var(--r-line)] pl-4"
                  metaClass="font-mono text-[11px] text-gray-500"
                  subClass="text-[13px] font-medium text-[color:var(--r-strong)]"
                >
                  <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
                </Entry>
              ))}
            </div>
          </section>
        )}

        <ProjectsSection items={resume.projects} Heading={Heading} />

        {education.length > 0 && (
          <section className="mb-6">
            <Heading>Education</Heading>
            <div className="space-y-2.5">
              {education.map(edu => (
                <Entry key={edu.id} title={join([edu.degree, edu.school], ', ')} meta={edu.date} titleClass="font-medium text-gray-900" metaClass="font-mono text-[11px] text-gray-500" />
              ))}
            </div>
          </section>
        )}

        <CertificationsSection items={resume.certifications} Heading={Heading} />

        {skills.length > 0 && (
          <section className="mb-6 break-inside-avoid">
            <Heading>Skills</Heading>
            <div className="flex flex-wrap gap-1.5">
              {skills.map(skill => (
                <span key={skill.id} className="rounded border border-[color:var(--r-line)] bg-[var(--r-soft)] px-2 py-0.5 font-mono text-[11px] text-[color:var(--r-strong)]">
                  {skill.name}
                </span>
              ))}
            </div>
          </section>
        )}

        <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} />
        <LanguagesSection items={resume.languages} Heading={Heading} />
      </div>
    </div>
  )
}
