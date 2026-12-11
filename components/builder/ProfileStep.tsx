'use client'
import AiAssist from '@/components/ai/AiAssist'
import { TextArea, TextField } from '@/components/ui/Field'
import PhotoField from '@/components/ui/PhotoField'
import type { Contact, ResumeData } from '@/lib/types'
import EditorLayout from './EditorLayout'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

export default function ProfileStep({ resume, onChange }: Props) {
  const setContact = (patch: Partial<Contact>) => onChange({ contact: { ...resume.contact, ...patch } })
  const { contact } = resume

  return (
    <EditorLayout resume={resume}>
      <section className="space-y-4">
        <PhotoField value={resume.photo} onChange={photo => onChange({ photo })} />
        <TextField label="Full name *" value={resume.name} placeholder="Jane Doe" autoComplete="name" onChange={e => onChange({ name: e.target.value })} />
        <TextField
          label="Professional title *"
          value={resume.title}
          placeholder="e.g. Frontend Developer"
          hint="Match the job title you are applying for."
          onChange={e => onChange({ title: e.target.value })}
        />
        <TextArea
          label="Professional summary"
          rows={5}
          value={resume.summary}
          placeholder="Two to four sentences on your strengths, experience and what you are looking for."
          hint={`${resume.summary.length} characters. 150 to 600 works best.`}
          onChange={e => onChange({ summary: e.target.value })}
        />
        <AiAssist
          actions={['summary', 'improve', 'grammar', 'feedback']}
          original={resume.summary}
          kind="paragraph"
          context={{
            title: resume.title,
            skills: resume.skills.map(skill => skill.name),
            experiences: resume.experiences.map(exp => ({ role: exp.role, company: exp.company, date: exp.date, details: exp.details }))
          }}
          onApply={summary => onChange({ summary })}
        />
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Contact details</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <TextField label="Email" type="email" autoComplete="email" value={contact.email} placeholder="jane@example.com" onChange={e => setContact({ email: e.target.value })} />
          <TextField label="Phone" type="tel" autoComplete="tel" value={contact.phone} placeholder="+1 555 010 2030" onChange={e => setContact({ phone: e.target.value })} />
          <TextField label="Location" value={contact.location} placeholder="Austin, TX" onChange={e => setContact({ location: e.target.value })} />
          <TextField label="LinkedIn" value={contact.linkedin} placeholder="linkedin.com/in/janedoe" onChange={e => setContact({ linkedin: e.target.value })} />
          <TextField label="Website or portfolio" className="sm:col-span-2" value={contact.website} placeholder="janedoe.dev" onChange={e => setContact({ website: e.target.value })} />
        </div>

        <div className="space-y-2">
          <p className="field-label !mb-0">Other links</p>
          {contact.links.map((link, index) => (
            <div key={index} className="flex gap-2">
              <input
                className="input flex-1"
                aria-label={`Link ${index + 1}`}
                value={link}
                placeholder="github.com/janedoe"
                onChange={e => setContact({ links: contact.links.map((l, i) => (i === index ? e.target.value : l)) })}
              />
              <button type="button" onClick={() => setContact({ links: contact.links.filter((_, i) => i !== index) })} className="btn btn-ghost !px-2.5" aria-label={`Remove link ${index + 1}`}>
                ×
              </button>
            </div>
          ))}
          {contact.links.length < 6 && (
            <button type="button" onClick={() => setContact({ links: [...contact.links, ''] })} className="btn btn-ghost !px-2.5 !py-1 text-xs">
              + Add a link
            </button>
          )}
        </div>
      </section>
    </EditorLayout>
  )
}
