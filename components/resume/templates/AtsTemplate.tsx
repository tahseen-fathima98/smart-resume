import { contactItems, toBullets } from '@/lib/resumeData'
import { Inline } from '../inline'
import { displayName, displayTitle, join, type TemplateProps } from '../parts'

function Heading({ children }: { children: string }) {
  return <h2 className="mb-1.5 border-b border-[color:var(--r-accent)] pb-0.5 text-[12px] font-bold uppercase tracking-wide text-[color:var(--r-strong)]">{children}</h2>
}

function Bullets({ text }: { text: string }) {
  const lines = toBullets(text)
  if (lines.length === 0) return null
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[12.5px] leading-snug text-gray-900">
      {lines.map((line, i) => (
        <li key={i}><Inline text={line} /></li>
      ))}
    </ul>
  )
}

/**
 * Built for applicant tracking systems: one column, black text, no icons or graphics, color only on the name and headings,
 * standard section names, and each job's title, company and dates on a single line.
 */
export default function AtsTemplate({ resume }: TemplateProps) {
  const { summary, contact, experiences, education, skills, projects, certifications, languages, extraSections } = resume

  return (
    <div className="r-frag px-[16mm] py-[14mm] text-[12.5px] leading-snug text-gray-900">
      <header className="mb-4 text-center">
        <h1 className="text-[24px] font-bold leading-tight text-[color:var(--r-strong)]">{displayName(resume)}</h1>
        <p className="text-[13px]">{displayTitle(resume)}</p>
        <p className="mt-1 text-[12px]">{contactItems(contact).join('  |  ')}</p>
      </header>

      {summary && (
        <section className="mb-4 break-inside-avoid">
          <Heading>Summary</Heading>
          <p>{summary}</p>
        </section>
      )}

      {experiences.length > 0 && (
        <section className="mb-4">
          <Heading>Work Experience</Heading>
          <div className="space-y-3">
            {experiences.map(exp => (
              <div key={exp.id} className="break-inside-avoid">
                <p>
                  <span className="font-bold">{exp.role}</span>
                  {exp.company && <span>, {exp.company}</span>}
                  {exp.date && <span>  |  {exp.date}</span>}
                </p>
                <Bullets text={exp.details} />
              </div>
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="mb-4">
          <Heading>Projects</Heading>
          <div className="space-y-3">
            {projects.map(project => (
              <div key={project.id} className="break-inside-avoid">
                <p>
                  <span className="font-bold">{project.name}</span>
                  {project.link && <span>  |  {project.link}</span>}
                </p>
                <Bullets text={project.details} />
              </div>
            ))}
          </div>
        </section>
      )}

      {education.length > 0 && (
        <section className="mb-4">
          <Heading>Education</Heading>
          <div className="space-y-1.5">
            {education.map(edu => (
              <p key={edu.id} className="break-inside-avoid">
                <span className="font-bold">{edu.degree}</span>
                {join([edu.school, edu.date], '  |  ') && <span>, {join([edu.school, edu.date], '  |  ')}</span>}
              </p>
            ))}
          </div>
        </section>
      )}

      {certifications.length > 0 && (
        <section className="mb-4">
          <Heading>Certifications</Heading>
          <div className="space-y-1">
            {certifications.map(cert => (
              <p key={cert.id} className="break-inside-avoid">
                <span className="font-bold">{cert.name}</span>
                {join([cert.issuer, cert.date], '  |  ') && <span>, {join([cert.issuer, cert.date], '  |  ')}</span>}
              </p>
            ))}
          </div>
        </section>
      )}

      {extraSections
        .filter(section => section.details.trim())
        .map(section => (
          <section key={section.id} className="mb-4">
            <Heading>{section.title || 'Additional Information'}</Heading>
            <Bullets text={section.details} />
          </section>
        ))}

      {skills.length > 0 && (
        <section className="mb-4 break-inside-avoid">
          <Heading>Skills</Heading>
          <p>{skills.map(s => s.name).join(', ')}</p>
        </section>
      )}

      {languages.length > 0 && (
        <section className="break-inside-avoid">
          <Heading>Languages</Heading>
          <p>{languages.map(l => (l.level ? `${l.name} (${l.level})` : l.name)).join(', ')}</p>
        </section>
      )}
    </div>
  )
}
