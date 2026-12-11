import {
  CertificationsSection,
  ContactRow,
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

/**
 * Section labels sit in the left margin: the heading floats into the padding with a negative margin, so the shared
 * sections (projects, certifications...) get the same editorial layout without knowing about it.
 */
function Label({ children }: { children: string }) {
  return <h2 className="float-left -ml-[36mm] w-[31mm] pt-[2px] text-[10px] font-semibold uppercase leading-snug tracking-[0.22em] text-[color:var(--r-accent)]">{children}</h2>
}

const SECTION = 'flow-root border-t border-gray-200 py-5 break-inside-avoid-page'

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase()

/** Editorial and calm: a monogram tile, labels in a left margin column and hairlines between sections. */
export default function MonographTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume
  const name = displayName(resume)

  return (
    <div className="r-frag px-[16mm] py-[15mm] text-[13px] leading-relaxed text-gray-700">
      <header className="mb-7 flex items-center gap-6">
        <div className="flex h-[24mm] w-[24mm] shrink-0 items-center justify-center bg-[var(--r-accent)] text-[28px] font-light tracking-[0.08em] text-white" aria-hidden>
          {initials(name) || 'YN'}
        </div>
        <div className="min-w-0">
          <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-gray-900">{name}</h1>
          <p className="mt-1 text-[11.5px] font-semibold uppercase tracking-[0.24em] text-[color:var(--r-strong)]">{displayTitle(resume)}</p>
          <ContactRow contact={contact} className="mt-3 text-[11.5px] text-gray-600" icons={false} />
        </div>
      </header>

      <div className="pl-[36mm]">
        {summary && (
          <section className={SECTION}>
            <Label>Profile</Label>
            <p>{summary}</p>
          </section>
        )}

        {experiences.length > 0 && (
          <section className="flow-root border-t border-gray-200 py-5">
            <Label>Experience</Label>
            <div className="space-y-4">
              {experiences.map(exp => (
                <Entry key={exp.id} title={exp.role} meta={exp.date} sub={exp.company} titleClass="text-[13.5px] font-semibold text-gray-900" metaClass="text-xs text-gray-500" subClass="text-[12.5px] font-medium text-[color:var(--r-strong)]">
                  <Details text={exp.details} className="mt-1.5" />
                </Entry>
              ))}
            </div>
          </section>
        )}

        <ProjectsSection items={resume.projects} Heading={Label} className="flow-root border-t border-gray-200 py-5" />

        {education.length > 0 && (
          <section className={SECTION}>
            <Label>Education</Label>
            <div className="space-y-2">
              {education.map(edu => (
                <Entry key={edu.id} title={edu.degree} meta={edu.date} sub={edu.school} titleClass="text-[13px] font-semibold text-gray-900" metaClass="text-xs text-gray-500" subClass="text-[12.5px] text-gray-600" />
              ))}
            </div>
          </section>
        )}

        {skills.length > 0 && (
          <section className={SECTION}>
            <Label>Skills</Label>
            <p>{join(skills.map(skill => skill.name), '  ·  ')}</p>
          </section>
        )}

        <CertificationsSection items={resume.certifications} Heading={Label} className={SECTION} />
        <ExtraSectionsBlock items={resume.extraSections} Heading={Label} className={SECTION} />
        <LanguagesSection items={resume.languages} Heading={Label} className={SECTION} />
      </div>
    </div>
  )
}
