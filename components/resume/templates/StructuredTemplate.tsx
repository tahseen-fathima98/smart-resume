import { contactItems } from '@/lib/resumeData'
import { Avatar, CertificationsSection, Details, displayName, displayTitle, Entry, ExtraSectionsBlock, join, ProjectsSection, type TemplateProps } from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-3 border-y border-[color:var(--r-accent)] py-1 text-[12.5px] font-bold uppercase tracking-[0.04em] text-[color:var(--r-accent)]">{children}</h2>
  )
}

/** An accent name, double-ruled section headings, a photo at the right and a skills grid. Classic ATS structure. */
export default function StructuredTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills, languages } = resume

  return (
    <div className="r-frag px-[16mm] py-[14mm]">
      <header className="mb-6 flex items-start justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[34px] font-extrabold uppercase leading-none tracking-tight text-[color:var(--r-accent)]">{displayName(resume)}</h1>
          <p className="mt-2.5 text-[17px] font-semibold uppercase tracking-wide text-gray-900">{displayTitle(resume)}</p>
          <p className="mt-2 text-[11.5px] leading-relaxed text-gray-600">{contactItems(contact).join('  |  ')}</p>
        </div>
        <Avatar src={resume.photo} size={104} shape="square" />
      </header>

      {summary && (
        <section className="mb-5 break-inside-avoid">
          <Heading>Summary</Heading>
          <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-5">
          <Heading>Professional Experience</Heading>
          <div className="space-y-3.5">
            {experiences.map(exp => (
              <Entry key={exp.id} title={join([exp.role, exp.company], ', ')} meta={exp.date} metaClass="text-[12.5px] font-semibold text-gray-900" titleClass="text-[13.5px] font-bold text-gray-900">
                <Details text={exp.details} className="mt-1 text-[12.5px] leading-relaxed text-gray-700" />
              </Entry>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-5" />

      {education.length > 0 && (
        <section className="mb-5">
          <Heading>Education</Heading>
          <div className="space-y-2.5">
            {education.map(edu => (
              <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} metaClass="text-[12.5px] font-semibold text-gray-900" titleClass="text-[13.5px] font-bold text-gray-900" subClass="text-[12.5px] text-gray-600" />
            ))}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <section className="mb-5 break-inside-avoid">
          <Heading>Technical Skills</Heading>
          <ul className="grid grid-cols-4 gap-x-5 gap-y-1 text-[12px] text-gray-700">
            {skills.map(skill => (
              <li key={skill.id}>{skill.name}</li>
            ))}
          </ul>
        </section>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-5" />
      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-5" />

      {languages.length > 0 && (
        <section className="break-inside-avoid">
          <Heading>Additional Information</Heading>
          <p className="text-[12.5px] text-gray-700">
            <span className="font-bold text-gray-900">Languages: </span>
            {languages.map(language => (language.level ? `${language.name} (${language.level})` : language.name)).join(', ')}
          </p>
        </section>
      )}
    </div>
  )
}
