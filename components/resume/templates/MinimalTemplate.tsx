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
  return <h2 className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[color:var(--r-accent)]">{children}</h2>
}

/** Quiet and content-first: no rules, color only on the headings, en-dash bullets and plenty of white space. */
export default function MinimalTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[18mm] py-[16mm] text-[13px]">
      <header className="mb-8">
        <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-gray-900">{displayName(resume)}</h1>
        <p className="mt-0.5 text-[14px] text-gray-500">{displayTitle(resume)}</p>
        <ContactLine contact={contact} className="mt-3 text-[11.5px] text-gray-500" />
      </header>

      {summary && <p className="mb-8 break-inside-avoid leading-relaxed text-gray-700">{summary}</p>}

      {experiences.length > 0 && (
        <section className="mb-8">
          <Heading>Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <Entry key={exp.id} title={join([exp.role, exp.company], '  ·  ')} meta={exp.date} titleClass="font-semibold text-gray-900" metaClass="text-xs text-gray-400">
                <Details text={exp.details} bullet="dash" className="mt-1 leading-relaxed text-gray-600" />
              </Entry>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-8" />

      {education.length > 0 && (
        <section className="mb-8">
          <Heading>Education</Heading>
          <div className="space-y-1.5">
            {education.map(edu => (
              <Entry key={edu.id} title={join([edu.degree, edu.school], '  ·  ')} meta={edu.date} titleClass="font-medium text-gray-900" metaClass="text-xs text-gray-400" />
            ))}
          </div>
        </section>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-8" />

      {skills.length > 0 && (
        <section className="mb-8 break-inside-avoid">
          <Heading>Skills</Heading>
          <p className="leading-relaxed text-gray-700">{join(skills.map(s => s.name), '  ·  ')}</p>
        </section>
      )}

      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-8" />

      <LanguagesSection items={resume.languages} Heading={Heading} />
    </div>
  )
}
