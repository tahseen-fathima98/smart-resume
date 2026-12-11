import {
  Avatar,
  CertificationsSection,
  ContactStack,
  Details,
  displayName,
  displayTitle,
  Entry,
  LanguagesSection,
  ProjectsSection,
  type TemplateProps
} from '../parts'

/** Every section is a row: its label in a narrow left column, its content on the right. */
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-gray-200 py-5" style={{ gridTemplateColumns: '21% 1fr' }}>
      <h2 className="pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.2em] text-[color:var(--r-accent)]">{label}</h2>
      <div>{children}</div>
    </section>
  )
}

/** A heading that renders nothing: Section already supplies the label column. */
const NoHeading = () => <></>

/** A full-width accent bar, uppercase name and a label column. Built for senior roles. */
export default function ExecutiveTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills, projects, certifications, languages } = resume

  return (
    <div>
      <div className="h-[8mm] w-full bg-[var(--r-accent)]" />

      <div className="r-frag px-[16mm] pb-[14mm] pt-[10mm]">
        <header className="mb-6 flex items-start justify-between gap-8">
          <div className="flex items-center gap-5">
            <Avatar src={resume.photo} size={88} />
            <div>
              <h1 className="text-[30px] font-bold uppercase leading-tight tracking-[0.1em] text-gray-900">{displayName(resume)}</h1>
              <p className="mt-2 text-[12px] uppercase tracking-[0.26em] text-gray-500">{displayTitle(resume)}</p>
            </div>
          </div>
          <ContactStack contact={contact} className="max-w-[46%] text-right text-[11.5px] text-gray-600 [&_li]:justify-end" iconClassName="text-[color:var(--r-accent)]" />
        </header>

        {summary && (
          <Section label="Profile">
            <p className="text-[13.5px] leading-[1.75] text-gray-700">{summary}</p>
          </Section>
        )}

        {experiences.length > 0 && (
          <Section label="Experience">
            <div className="space-y-5">
              {experiences.map(exp => (
                <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} titleClass="text-[14.5px] font-semibold text-gray-900" subClass="text-[13px] font-medium text-[color:var(--r-accent)]">
                  <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
                </Entry>
              ))}
            </div>
          </Section>
        )}

        {projects.length > 0 && (
          <Section label="Projects">
            <ProjectsSection items={projects} Heading={NoHeading} className="" />
          </Section>
        )}

        {education.length > 0 && (
          <Section label="Education">
            <div className="space-y-2.5">
              {education.map(edu => (
                <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} />
              ))}
            </div>
          </Section>
        )}

        {certifications.length > 0 && (
          <Section label="Certifications">
            <CertificationsSection items={certifications} Heading={NoHeading} className="" />
          </Section>
        )}

        {resume.extraSections
          .filter(section => section.details.trim())
          .map(section => (
            <Section key={section.id} label={section.title || 'Additional'}>
              <Details text={section.details} className="text-[13px] leading-relaxed text-gray-700" />
            </Section>
          ))}

        {skills.length > 0 && (
          <Section label="Strengths">
            <p className="text-[13px] leading-loose text-gray-700">{skills.map(s => s.name).join('   |   ')}</p>
          </Section>
        )}

        {languages.length > 0 && (
          <Section label="Languages">
            <LanguagesSection items={languages} Heading={NoHeading} />
          </Section>
        )}
      </div>
    </div>
  )
}
