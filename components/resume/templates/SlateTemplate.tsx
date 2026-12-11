import { Avatar, ContactStack, Details, displayName, displayTitle, Entry, ExtraSectionsBlock, ProjectsSection, SkillMeter, type TemplateProps } from '../parts'

function MainHeading({ children }: { children: string }) {
  return (
    <h2 className="mb-3 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-[color:var(--r-accent)]">
      {children}
      <span className="h-px flex-1 bg-gray-200" />
    </h2>
  )
}

function SideHeading({ children }: { children: string }) {
  return <h2 className="mb-2.5 border-b border-white/25 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-white">{children}</h2>
}

/** A dark full-height sidebar with the photo, contact and skills beside a clean experience column. */
export default function SlateTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills, certifications, languages } = resume

  return (
    <div>
      {/* The sidebar color is painted on the page itself, so it runs edge to edge on every sheet. */}
      <div className="absolute inset-y-0 left-0 w-[33%] bg-[var(--r-accent)]" />

      {/* Document order puts the main column first (text extraction reads it first); the sidebar is shown on the left. */}
      <div className="r-frag relative grid py-[14mm]" style={{ gridTemplateColumns: '33% 1fr' }}>
        <div className="pl-[11mm] pr-[14mm]">
          <header className="mb-7">
            <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-tight text-gray-900">{displayName(resume)}</h1>
            <p className="mt-2.5 text-[13px] font-medium uppercase tracking-[0.16em] text-gray-500">{displayTitle(resume)}</p>
          </header>

          {summary && (
            <section className="mb-6 break-inside-avoid">
              <MainHeading>Profile</MainHeading>
              <p className="text-[13px] leading-relaxed text-gray-700">{summary}</p>
            </section>
          )}

          {experiences.length > 0 && (
            <section className="mb-6">
              <MainHeading>Experience</MainHeading>
              <div className="space-y-4">
                {experiences.map(exp => (
                  <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} subClass="text-[13px] font-medium text-[color:var(--r-accent)]">
                    <Details text={exp.details} className="mt-1.5 text-[13px] leading-relaxed text-gray-700" />
                  </Entry>
                ))}
              </div>
            </section>
          )}

          <ProjectsSection items={resume.projects} Heading={MainHeading} className="" />
          <ExtraSectionsBlock items={resume.extraSections} Heading={MainHeading} className="mt-6" />
        </div>

        <aside className="order-first space-y-6 px-[8mm] text-white">
          {resume.photo && <Avatar src={resume.photo} size={112} className="mx-auto ring-4 ring-white/25" />}

          <ContactStack contact={contact} className="text-[11.5px] text-white/90" iconClassName="text-white" />

          {skills.length > 0 && (
            <section>
              <SideHeading>Skills</SideHeading>
              <ul className={resume.design.skillLevels ? 'space-y-2.5' : 'space-y-1.5'}>
                {skills.map(skill => (
                  <li key={skill.id} className="text-[12.5px] text-white/95">
                    {resume.design.skillLevels ? <SkillMeter name={skill.name} level={skill.level} light /> : skill.name}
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
                    <p className="text-[12.5px] font-semibold leading-snug">{edu.degree}</p>
                    <p className="text-xs text-white/80">{edu.school}</p>
                    <p className="text-xs text-white/65">{edu.date}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {certifications.length > 0 && (
            <section>
              <SideHeading>Certifications</SideHeading>
              <div className="space-y-2.5">
                {certifications.map(cert => (
                  <div key={cert.id} className="break-inside-avoid">
                    <p className="text-[12.5px] font-semibold leading-snug">{cert.name}</p>
                    <p className="text-xs text-white/75">{[cert.issuer, cert.date].filter(Boolean).join(' · ')}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {languages.length > 0 && (
            <section className="break-inside-avoid">
              <SideHeading>Languages</SideHeading>
              <ul className="space-y-1">
                {languages.map(language => (
                  <li key={language.id} className="text-[12.5px] text-white/95">
                    {language.name}
                    {language.level && <span className="text-white/70"> · {language.level}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
