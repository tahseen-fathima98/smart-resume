import {
  CertificationsSection,
  ContactLine,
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
  return <h2 className="mb-2 border-b border-gray-200 pb-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--r-strong)]">{children}</h2>
}

/** Dense and tidy for long careers: small type, one-line job headers, and education beside skills. ATS-safe. */
export default function CompactTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[14mm] py-[12mm] text-[12px] leading-snug text-gray-700">
      <header className="mb-4 flex items-end justify-between gap-6 border-b-2 border-[color:var(--r-accent)] pb-3">
        <div className="min-w-0">
          <h1 className="text-[25px] font-bold leading-tight text-gray-900">{displayName(resume)}</h1>
          <p className="text-[13px] font-medium text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
        </div>
        <ContactLine contact={contact} className="max-w-[58%] text-right text-[11px] text-gray-600" />
      </header>

      {summary && (
        <section className="mb-4 break-inside-avoid">
          <Heading>Summary</Heading>
          <p>{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-4">
          <Heading>Experience</Heading>
          <div className="space-y-2.5">
            {experiences.map(exp => (
              <Entry key={exp.id} title={join([exp.role, exp.company], '  ·  ')} meta={exp.date} titleClass="text-[12.5px] font-semibold text-gray-900" metaClass="text-[11px] text-gray-500">
                <Details text={exp.details} className="mt-0.5 leading-snug" />
              </Entry>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-4" />

      {(education.length > 0 || skills.length > 0) && (
        <div className="mb-4 grid grid-cols-2 gap-6">
          {education.length > 0 && (
            <section className="break-inside-avoid">
              <Heading>Education</Heading>
              <div className="space-y-1.5">
                {education.map(edu => (
                  <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} titleClass="text-[12px] font-semibold text-gray-900" metaClass="text-[11px] text-gray-500" subClass="text-[11.5px] text-gray-600" />
                ))}
              </div>
            </section>
          )}
          {skills.length > 0 && (
            <section className="break-inside-avoid">
              <Heading>Skills</Heading>
              <p>{join(skills.map(skill => skill.name), ', ')}</p>
            </section>
          )}
        </div>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-4" />
      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-4" />
      <LanguagesSection items={resume.languages} Heading={Heading} />
    </div>
  )
}
