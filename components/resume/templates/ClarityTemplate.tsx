import {
  Avatar,
  CertificationsSection,
  ContactStack,
  Details,
  displayName,
  displayTitle,
  Entry,
  ExtraSectionsBlock,
  LanguagesSection,
  ProjectsSection,
  SkillMeter,
  type TemplateProps
} from '../parts'

function MainHeading({ children }: { children: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-2.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">
      <span className="h-[3px] w-5 rounded-full bg-[var(--r-accent)]" />
      {children}
    </h2>
  )
}

function SideHeading({ children }: { children: string }) {
  return <h2 className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-[color:var(--r-strong)]">{children}</h2>
}

/** A soft tinted sidebar with photo, contact, skills and education beside a calm main column. */
export default function ClarityTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div>
      {/* Painted on the page itself, so the tint runs to the bottom of every sheet. */}
      <div className="absolute inset-y-0 left-0 w-[31%] bg-[var(--r-soft)]" />

      {/* The main column comes first in the document so text extraction reads it first; the sidebar is shown on the left. */}
      <div className="r-frag relative grid py-[14mm]" style={{ gridTemplateColumns: '31% 1fr' }}>
        <div className="pl-[9mm] pr-[14mm] text-[13px] text-gray-700">
          <header className="mb-7">
            <h1 className="text-[31px] font-bold leading-[1.1] tracking-tight text-gray-900">{displayName(resume)}</h1>
            <p className="mt-1.5 text-[14px] font-medium text-[color:var(--r-accent)]">{displayTitle(resume)}</p>
          </header>

          {summary && (
            <section className="mb-6 break-inside-avoid">
              <MainHeading>Profile</MainHeading>
              <p className="leading-relaxed">{summary}</p>
            </section>
          )}

          {experiences.length > 0 && (
            <section className="mb-6">
              <MainHeading>Experience</MainHeading>
              <div className="space-y-4">
                {experiences.map(exp => (
                  <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} subClass="text-[13px] font-medium text-[color:var(--r-strong)]">
                    <Details text={exp.details} className="mt-1.5 leading-relaxed" />
                  </Entry>
                ))}
              </div>
            </section>
          )}

          <ProjectsSection items={resume.projects} Heading={MainHeading} className="mb-6" />
          <ExtraSectionsBlock items={resume.extraSections} Heading={MainHeading} className="mb-6" />
        </div>

        <aside className="order-first space-y-6 px-[8mm]">
          {resume.photo && <Avatar src={resume.photo} size={104} className="mx-auto ring-4 ring-white" />}

          <section>
            <SideHeading>Contact</SideHeading>
            <ContactStack contact={contact} className="text-[11.5px] text-gray-700" iconClassName="text-[color:var(--r-accent)]" />
          </section>

          {skills.length > 0 && (
            <section>
              <SideHeading>Skills</SideHeading>
              <ul className={resume.design.skillLevels ? 'space-y-2.5' : 'space-y-1'}>
                {skills.map(skill => (
                  <li key={skill.id} className="text-[12.5px] text-gray-800">
                    {resume.design.skillLevels ? <SkillMeter name={skill.name} level={skill.level} /> : skill.name}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {education.length > 0 && (
            <section>
              <SideHeading>Education</SideHeading>
              <div className="space-y-3">
                {education.map(edu => (
                  <div key={edu.id} className="break-inside-avoid">
                    <p className="text-[12.5px] font-semibold leading-snug text-gray-900">{edu.degree}</p>
                    <p className="text-xs text-gray-600">{edu.school}</p>
                    <p className="text-xs text-gray-500">{edu.date}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <CertificationsSection items={resume.certifications} Heading={SideHeading} className="" />
          <LanguagesSection items={resume.languages} Heading={SideHeading} />
        </aside>
      </div>
    </div>
  )
}
