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
  return (
    <h2 className="mb-3.5 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.3em] text-[color:var(--r-strong)]">
      <span className="h-px flex-1 bg-[var(--r-line)]" />
      {children}
      <span className="h-px flex-1 bg-[var(--r-line)]" />
    </h2>
  )
}

/** Centered and refined: a letter-spaced name, headings framed by hairlines, and generous white space. */
export default function ElegantTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[18mm] py-[16mm] text-[13px] text-gray-700">
      <header className="mb-8 text-center">
        <h1 className="text-[30px] font-light uppercase leading-tight tracking-[0.22em] text-gray-900">{displayName(resume)}</h1>
        <p className="mt-2 text-[11.5px] font-medium uppercase tracking-[0.32em] text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
        <ContactLine contact={contact} className="mt-3.5 text-[11.5px] text-gray-500" />
        <div className="mx-auto mt-6 h-px w-16 bg-[var(--r-accent)]" />
      </header>

      {summary && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Profile</Heading>
          <p className="text-center leading-relaxed">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-7">
          <Heading>Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} titleClass="text-[13.5px] font-semibold text-gray-900" metaClass="text-xs italic text-gray-500" subClass="text-[13px] italic text-[color:var(--r-strong)]">
                <Details text={exp.details} className="mt-1.5 leading-relaxed" />
              </Entry>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-7" />

      {education.length > 0 && (
        <section className="mb-7">
          <Heading>Education</Heading>
          <div className="space-y-2.5">
            {education.map(edu => (
              <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} titleClass="text-[13px] font-semibold text-gray-900" metaClass="text-xs italic text-gray-500" subClass="text-[12.5px] italic text-gray-600" />
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Skills</Heading>
          <p className="text-center leading-relaxed">{join(skills.map(skill => skill.name), '  ·  ')}</p>
        </section>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-7" />
      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-7" />
      <LanguagesSection items={resume.languages} Heading={Heading} className="text-center" />
    </div>
  )
}
