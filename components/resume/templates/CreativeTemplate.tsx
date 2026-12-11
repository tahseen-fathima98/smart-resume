import { contactItems } from '@/lib/resumeData'
import {
  Avatar,
  CertificationsSection,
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
    <h2 className="mb-3.5 flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">
      <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[var(--r-accent)]" />
      {children}
    </h2>
  )
}

/** A full-width accent banner with soft shapes, a timeline for experience and rounded skill chips. */
export default function CreativeTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div>
      <header className="relative flex items-center justify-between gap-8 overflow-hidden bg-[var(--r-accent)] px-[16mm] pb-[11mm] pt-[14mm] text-white">
        <span className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/10" />
        <span className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/10" />
        <div className="relative min-w-0">
          <h1 className="text-[36px] font-extrabold leading-none tracking-tight">{displayName(resume)}</h1>
          <p className="mt-2.5 text-[15px] opacity-90">{displayTitle(resume)}</p>
          <ul className="mt-4 flex flex-wrap gap-1.5 text-[11px]">
            {contactItems(contact).map(item => (
              <li key={item} className="rounded-full bg-white/15 px-3 py-1">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <Avatar src={resume.photo} size={104} className="relative z-10 ring-4 ring-white/40" />
      </header>

      <div className="r-frag px-[16mm] pb-[14mm] pt-[10mm]">
        {summary && (
          <section className="mb-6 break-inside-avoid">
            <Heading>About me</Heading>
            <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
          </section>
        )}

        {experiences.length > 0 && (
          <section className="mb-6">
            <Heading>Experience</Heading>
            <div className="ml-1 space-y-4 border-l-2 border-[color:var(--r-line)] pl-5">
              {experiences.map(exp => (
                <div key={exp.id} className="relative break-inside-avoid">
                  <span className="absolute -left-[27px] top-[5px] h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--r-accent)]" />
                  <Entry title={exp.role} meta={exp.date} sub={exp.company} metaClass="text-xs font-semibold text-[color:var(--r-strong)]" subClass="text-[13px] text-gray-600">
                    <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
                  </Entry>
                </div>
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
                <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} />
              ))}
            </div>
          </section>
        )}

        <CertificationsSection items={resume.certifications} Heading={Heading} />

        {skills.length > 0 && (
          <section className="mb-6 break-inside-avoid">
            <Heading>Skills</Heading>
            <div className="flex flex-wrap gap-2">
              {skills.map(skill => (
                <span key={skill.id} className="rounded-full bg-[var(--r-soft)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--r-strong)]">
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
