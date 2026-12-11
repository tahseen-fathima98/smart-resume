import {
  Avatar,
  CertificationsSection,
  ContactRow,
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
  return <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">{children}</h2>
}

function SideHeading({ children }: { children: string }) {
  return <h2 className="mb-2.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">{children}</h2>
}

/** A full-width color band for the header, then experience on the wide side and details on a narrow side. */
export default function ModernTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div>
      <header className="flex items-center justify-between gap-8 bg-[var(--r-accent)] px-[16mm] pb-[10mm] pt-[13mm] text-white">
        <div className="min-w-0">
          <h1 className="text-[34px] font-extrabold leading-none tracking-tight">{displayName(resume)}</h1>
          <p className="mt-2.5 text-[15px] font-medium opacity-90">{displayTitle(resume)}</p>
          <ContactRow contact={contact} className="mt-4 text-[11.5px] opacity-95" iconClassName="text-white" />
        </div>
        <Avatar src={resume.photo} size={104} className="ring-4 ring-white/30" />
      </header>

      {/* The side column comes last in the document, so text extraction reads the main column first. */}
      <div className="r-frag grid gap-[9mm] px-[16mm] py-[10mm]" style={{ gridTemplateColumns: '1fr 29%' }}>
        <div className="space-y-6">
          {summary && (
            <section className="break-inside-avoid">
              <MainHeading>Profile</MainHeading>
              <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
            </section>
          )}

          {experiences.length > 0 && (
            <section>
              <MainHeading>Experience</MainHeading>
              <div className="space-y-4">
                {experiences.map(exp => (
                  <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} subClass="text-[13px] font-medium text-[color:var(--r-strong)]">
                    <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
                  </Entry>
                ))}
              </div>
            </section>
          )}

          <ProjectsSection items={resume.projects} Heading={MainHeading} className="" />
          <ExtraSectionsBlock items={resume.extraSections} Heading={MainHeading} className="" />
        </div>

        <aside className="space-y-6 border-l border-gray-200 pl-[7mm]">
          {skills.length > 0 && (
            <section>
              <SideHeading>Skills</SideHeading>
              <ul className={resume.design.skillLevels ? 'space-y-2.5' : 'space-y-1.5'}>
                {skills.map(skill =>
                  resume.design.skillLevels ? (
                    <li key={skill.id} className="text-[12.5px] text-gray-800">
                      <SkillMeter name={skill.name} level={skill.level} />
                    </li>
                  ) : (
                    <li key={skill.id} className="flex items-center gap-2 text-[12.5px] text-gray-800">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--r-accent)]" />
                      {skill.name}
                    </li>
                  )
                )}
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
