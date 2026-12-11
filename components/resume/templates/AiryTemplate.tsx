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
  return <h2 className="mb-2.5 text-[22px] font-normal leading-tight tracking-tight text-[color:var(--r-accent)]">{children}</h2>
}

/** Spacious and modern: large light headings in the accent color, company-first jobs, a quiet contact block. */
export default function AiryTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[17mm] py-[15mm]">
      <header className="mb-8 flex items-start justify-between gap-8">
        <div className="min-w-0">
          <h1 className="text-[40px] font-normal leading-none tracking-tight text-[color:var(--r-accent)]">{displayName(resume)}</h1>
          <p className="mt-3 text-[16px] text-[color:var(--r-accent)] opacity-90">{displayTitle(resume)}</p>
        </div>
        <ContactStack contact={contact} className="max-w-[44%] text-right text-[11.5px] text-gray-600 [&_li]:justify-end" iconClassName="text-[color:var(--r-accent)]" />
      </header>

      {summary && (
        <section className="mb-7 break-inside-avoid">
          <p className="text-[13px] leading-[1.7] text-gray-800">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-7">
          <Heading>Professional Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <Entry
                key={exp.id}
                title={exp.company || exp.role}
                meta={exp.date}
                sub={exp.company ? exp.role : undefined}
                titleClass="text-[13px] font-medium text-[color:var(--r-accent)]"
                subClass="text-[13px] font-semibold text-gray-900"
                metaClass="text-[12px] text-[color:var(--r-accent)]"
              >
                <Details text={exp.details} className="mt-1.5 text-[12.5px] leading-relaxed text-gray-700" />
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
              <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} titleClass="text-[13px] font-medium text-[color:var(--r-accent)]" subClass="text-[13px] text-gray-900" metaClass="text-[12px] text-[color:var(--r-accent)]" />
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-7 break-inside-avoid">
          <Heading>Areas of Expertise</Heading>
          <ul className="grid grid-cols-3 gap-x-6 gap-y-1.5 text-[12.5px] text-gray-800">
            {skills.map(skill => (
              <li key={skill.id} className="flex items-start gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--r-accent)]" />
                {skill.name}
              </li>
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
