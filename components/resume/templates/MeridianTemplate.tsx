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
    <h2 className="mb-3 flex items-center gap-3 text-[11.5px] font-bold uppercase tracking-[0.16em] text-[color:var(--r-strong)]">
      {children}
      <span className="h-px flex-1 bg-gray-200" />
    </h2>
  )
}

function PanelHeading({ children }: { children: string }) {
  return <h2 className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[color:var(--r-strong)]">{children}</h2>
}

const PANEL = 'break-inside-avoid rounded-lg bg-gray-50 p-[4.5mm] ring-1 ring-gray-100'

/** An introduction (name, title and profile) across the top, then experience beside soft card panels on the right. */
export default function MeridianTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[14mm] py-[14mm] text-[13px] leading-relaxed text-gray-700">
      <header className="mb-7 flex items-center justify-between gap-8 border-b border-gray-200 pb-6">
        <div className="min-w-0">
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-gray-900">{displayName(resume)}</h1>
          <p className="mt-1 inline-block border-b-2 border-[color:var(--r-accent)] pb-0.5 text-[14px] font-medium text-[color:var(--r-strong)]">{displayTitle(resume)}</p>
          {summary && <p className="mt-4 max-w-[128mm] text-[13px] leading-relaxed text-gray-600">{summary}</p>}
        </div>
        {resume.photo && <Avatar src={resume.photo} size={104} className="ring-4 ring-[color:var(--r-soft)]" />}
      </header>

      {/* The main column comes first in the document so text extraction reads it first. */}
      <div className="grid gap-[8mm]" style={{ gridTemplateColumns: '1fr 31%' }}>
        <div className="min-w-0 space-y-6">
          {experiences.length > 0 && (
            <section>
              <MainHeading>Experience</MainHeading>
              <div className="space-y-4">
                {experiences.map(exp => (
                  <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} subClass="text-[12.5px] font-medium text-[color:var(--r-strong)]">
                    <Details text={exp.details} className="mt-1.5" />
                  </Entry>
                ))}
              </div>
            </section>
          )}
          <ProjectsSection items={resume.projects} Heading={MainHeading} className="" />
          <ExtraSectionsBlock items={resume.extraSections} Heading={MainHeading} className="" />
        </div>

        <aside className="space-y-4">
          <section className={PANEL}>
            <PanelHeading>Contact</PanelHeading>
            <ContactStack contact={contact} className="text-[10.5px] text-gray-700" iconClassName="text-[color:var(--r-accent)]" />
          </section>

          {skills.length > 0 && (
            <section className={PANEL}>
              <PanelHeading>Skills</PanelHeading>
              {resume.design.skillLevels ? (
                <ul className="space-y-2">
                  {skills.map(skill => (
                    <li key={skill.id} className="text-[12px] text-gray-800"><SkillMeter name={skill.name} level={skill.level} /></li>
                  ))}
                </ul>
              ) : (
                <ul className="flex flex-wrap gap-1">
                  {skills.map(skill => (
                    <li key={skill.id} className="rounded bg-white px-1.5 py-0.5 text-[11.5px] text-gray-800 ring-1 ring-gray-200">{skill.name}</li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {education.length > 0 && (
            <section className={PANEL}>
              <PanelHeading>Education</PanelHeading>
              <div className="space-y-2.5">
                {education.map(edu => (
                  <div key={edu.id}>
                    <p className="text-[12px] font-semibold leading-snug text-gray-900">{edu.degree}</p>
                    <p className="text-[11.5px] text-gray-600">{edu.school}</p>
                    <p className="text-[11px] text-gray-500">{edu.date}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <CertificationsSection items={resume.certifications} Heading={PanelHeading} className={PANEL} />
          <LanguagesSection items={resume.languages} Heading={PanelHeading} className={PANEL} />
        </aside>
      </div>
    </div>
  )
}
