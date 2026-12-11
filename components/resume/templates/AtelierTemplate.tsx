import {
  CertificationsSection,
  ContactStack,
  Details,
  displayName,
  displayTitle,
  Entry,
  ExtraSectionsBlock,
  LanguagesSection,
  ProjectsSection,
  type TemplateProps
} from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-4 text-[17px] font-light tracking-tight text-gray-900">
      {children}
      <span className="mt-1.5 block h-[2px] w-7 bg-[var(--r-accent)]" />
    </h2>
  )
}

/** Refined and expressive: first name bold over last name light, a slim accent edge and large light headings. */
export default function AtelierTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume
  const [first, ...rest] = displayName(resume).split(/\s+/)

  return (
    <div>
      {/* Painted on the page itself, so the edge runs down every sheet. */}
      <div className="absolute inset-y-0 left-0 w-[4mm] bg-[var(--r-accent)]" />

      <div className="r-frag relative px-[18mm] py-[16mm] text-[13px] leading-relaxed text-gray-700">
        <header className="mb-9 flex items-end justify-between gap-8">
          <div className="min-w-0">
            <h1 className="text-[38px] leading-[1.02] tracking-tight text-gray-900">
              <span className="block font-bold">{first}</span>
              {rest.length > 0 && <span className="block font-light">{rest.join(' ')}</span>}
            </h1>
            <p className="mt-3 text-[11.5px] font-semibold uppercase tracking-[0.26em] text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
          </div>
          <ContactStack contact={contact} className="shrink-0 pb-1 text-[11.5px] text-gray-600" iconClassName="text-[color:var(--r-accent)]" />
        </header>

        {summary && <p className="mb-8 break-inside-avoid text-[14px] leading-relaxed text-gray-600">{summary}</p>}

        {experiences.length > 0 && (
          <section className="mb-8">
            <Heading>Experience</Heading>
            <div className="space-y-5">
              {experiences.map(exp => (
                <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} titleClass="text-[14px] font-semibold text-gray-900" metaClass="text-xs text-gray-400" subClass="text-[12.5px] italic text-[color:var(--r-strong)]">
                  <Details text={exp.details} className="mt-1.5" />
                </Entry>
              ))}
            </div>
          </section>
        )}

        <ProjectsSection items={resume.projects} Heading={Heading} className="mb-8" />

        {skills.length > 0 && (
          <section className="mb-8 break-inside-avoid">
            <Heading>Skills</Heading>
            <ul className="flex flex-wrap gap-2">
              {skills.map(skill => (
                <li key={skill.id} className="rounded-full border border-[color:var(--r-line)] px-3 py-0.5 text-[12px] text-gray-700">{skill.name}</li>
              ))}
            </ul>
          </section>
        )}

        {education.length > 0 && (
          <section className="mb-8">
            <Heading>Education</Heading>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3">
              {education.map(edu => (
                <div key={edu.id} className="break-inside-avoid">
                  <p className="font-semibold text-gray-900">{edu.degree}</p>
                  <p className="text-[12.5px] text-gray-600">{edu.school}</p>
                  <p className="text-xs text-gray-400">{edu.date}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-8" />
        <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-8" />
        <LanguagesSection items={resume.languages} Heading={Heading} />
      </div>
    </div>
  )
}
