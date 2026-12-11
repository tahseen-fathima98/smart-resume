import { formatDateRange } from '@/lib/resumeData'
import { ImpactDetails, ImpactText } from '../impact'
import { CertificationsSection, ContactStack, displayName, displayTitle, ExtraSectionsBlock, LanguagesSection, ProjectsSection, type TemplateProps } from '../parts'

function Heading({ children }: { children: string }) {
  return (
    <h2 className="mb-3.5 flex items-center gap-2.5 text-[11.5px] font-bold uppercase tracking-[0.16em] text-gray-900">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--r-accent)]" />
      {children}
      <span className="h-px flex-1 bg-gray-200" />
    </h2>
  )
}

/** Results first: every number that shows impact in your bullets (40%, 2M+, $1.2M) is picked out in the accent color. */
export default function SignalTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills } = resume

  return (
    <div className="r-frag px-[16mm] py-[15mm] text-[13px] leading-relaxed text-gray-700">
      <header className="mb-7">
        <div className="flex items-start justify-between gap-8">
          <div className="min-w-0">
            <h1 className="text-[33px] font-extrabold leading-[1.05] tracking-tight text-gray-900">{displayName(resume)}</h1>
            <p className="mt-1.5 text-[14.5px] font-medium text-gray-600">{displayTitle(resume)}</p>
          </div>
          <ContactStack contact={contact} className="shrink-0 pt-1 text-[11.5px] text-gray-600" iconClassName="text-[color:var(--r-accent)]" />
        </div>
        <div className="mt-5 flex gap-1" aria-hidden>
          <span className="h-1 w-16 rounded-full bg-[var(--r-accent)]" />
          <span className="h-1 w-5 rounded-full bg-[var(--r-line)]" />
        </div>
      </header>

      {summary && (
        <section className="mb-6 break-inside-avoid">
          <Heading>Profile</Heading>
          <p><ImpactText text={summary} /></p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-6">
          <Heading>Experience</Heading>
          <div className="space-y-4">
            {experiences.map(exp => (
              <div key={exp.id} className="break-inside-avoid">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-[14px] font-semibold leading-snug text-gray-900">
                    {exp.role}
                    {exp.company && <span className="font-medium text-[color:var(--r-strong)]">  ·  {exp.company}</span>}
                  </h3>
                  {exp.date && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--r-soft)] px-2.5 py-0.5 text-[10.5px] font-medium tabular-nums text-[color:var(--r-strong)]">
                      {formatDateRange(exp.date)}
                    </span>
                  )}
                </div>
                <ImpactDetails text={exp.details} className="mt-1.5" />
              </div>
            ))}
          </div>
        </section>
      )}

      <ProjectsSection items={resume.projects} Heading={Heading} className="mb-6" />

      {skills.length > 0 && (
        <section className="mb-6 break-inside-avoid">
          <Heading>Skills</Heading>
          <ul className="flex flex-wrap gap-1.5">
            {skills.map(skill => (
              <li key={skill.id} className="rounded-md border border-[color:var(--r-line)] px-2 py-0.5 text-[12px] text-gray-800">{skill.name}</li>
            ))}
          </ul>
        </section>
      )}

      {education.length > 0 && (
        <section className="mb-6">
          <Heading>Education</Heading>
          <div className="space-y-2">
            {education.map(edu => (
              <div key={edu.id} className="flex items-baseline justify-between gap-4 break-inside-avoid">
                <p>
                  <span className="font-semibold text-gray-900">{edu.degree}</span>
                  {edu.school && <span className="text-gray-600">, {edu.school}</span>}
                </p>
                {edu.date && <span className="shrink-0 text-xs tabular-nums text-gray-500">{formatDateRange(edu.date)}</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      <CertificationsSection items={resume.certifications} Heading={Heading} className="mb-6" />
      <ExtraSectionsBlock items={resume.extraSections} Heading={Heading} className="mb-6" />
      <LanguagesSection items={resume.languages} Heading={Heading} />
    </div>
  )
}
