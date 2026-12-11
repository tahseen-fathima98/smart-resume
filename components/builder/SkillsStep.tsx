'use client'
import { useState } from 'react'
import { Toggle } from '@/components/ui/Controls'
import { TextArea, TextField } from '@/components/ui/Field'
import { CloseIcon } from '@/components/ui/Icons'
import { EmptyNote, ItemCard, SectionHeader } from '@/components/ui/ItemCard'
import { newCertification, newExtraSection, newLanguage, newProject, newSkill } from '@/lib/resumeData'
import type { Certification, ExtraSection, Language, Project, ResumeData } from '@/lib/types'
import EditorLayout from './EditorLayout'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

const SUGGESTIONS = ['Communication', 'Leadership', 'Project management', 'Problem solving', 'Teamwork', 'Data analysis', 'JavaScript', 'Python']

export default function SkillsStep({ resume, onChange }: Props) {
  return (
    <EditorLayout resume={resume}>
      <SkillsEditor resume={resume} onChange={onChange} />
      <ProjectsEditor items={resume.projects} onChange={projects => onChange({ projects })} />
      <CertificationsEditor items={resume.certifications} onChange={certifications => onChange({ certifications })} />
      <LanguagesEditor items={resume.languages} onChange={languages => onChange({ languages })} />
      <ExtraSectionsEditor items={resume.extraSections} onChange={extraSections => onChange({ extraSections })} />
    </EditorLayout>
  )
}

function SkillsEditor({ resume, onChange }: Props) {
  const [draft, setDraft] = useState('')
  const { skills } = resume

  const has = (name: string) => skills.some(s => s.name.toLowerCase() === name.toLowerCase())

  // Accepts one skill or a comma-separated list, ignoring blanks and duplicates.
  const add = (input: string) => {
    const names = input.split(',').map(n => n.trim()).filter(Boolean)
    const fresh = names.filter((name, i) => !has(name) && names.findIndex(n => n.toLowerCase() === name.toLowerCase()) === i)
    if (fresh.length) onChange({ skills: [...skills, ...fresh.map(newSkill)] })
    setDraft('')
  }

  const suggestions = SUGGESTIONS.filter(s => !has(s))

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Skills</h3>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className="input flex-1"
          aria-label="Add a skill"
          placeholder="Type a skill and press Enter. Separate several with commas."
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add(draft)
            }
          }}
        />
        <button onClick={() => add(draft)} disabled={!draft.trim()} className="btn btn-primary">Add</button>
      </div>
      <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
        Applicant tracking systems match exact keywords, so use the same names that appear in the job posting.
      </p>

      {skills.length > 0 && (
        <Toggle
          label="Show skill levels on templates that support them"
          checked={resume.design.skillLevels}
          onChange={skillLevels => onChange({ design: { ...resume.design, skillLevels } })}
        />
      )}

      {skills.length === 0 ? (
        <EmptyNote>No skills added yet.</EmptyNote>
      ) : resume.design.skillLevels ? (
        <ul className="space-y-1.5" aria-label="Your skills and levels">
          {skills.map(skill => (
            <li key={skill.id} className="flex items-center gap-3 rounded-lg px-3 py-2" style={{ background: 'var(--bg-muted)' }}>
              <span className="min-w-0 flex-1 truncate text-sm" style={{ color: 'var(--text)' }}>{skill.name}</span>
              <div className="flex items-center gap-1" role="group" aria-label={`Level for ${skill.name}`}>
                {[1, 2, 3, 4, 5].map(level => (
                  <button
                    key={level}
                    type="button"
                    aria-label={`${skill.name}: level ${level}`}
                    aria-pressed={skill.level >= level}
                    // Clicking the current level again clears it.
                    onClick={() => onChange({ skills: skills.map(s => (s.id === skill.id ? { ...s, level: s.level === level ? 0 : level } : s)) })}
                    className="h-3.5 w-3.5 rounded-full transition-colors"
                    style={{ background: skill.level >= level ? 'var(--accent)' : 'var(--border-strong)' }}
                  />
                ))}
              </div>
              <button onClick={() => onChange({ skills: skills.filter(s => s.id !== skill.id) })} className="rounded p-0.5 opacity-60 hover:opacity-100" aria-label={`Remove ${skill.name}`}>
                <CloseIcon size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-wrap gap-2" aria-label="Your skills">
          {skills.map(skill => (
            <li key={skill.id} className="badge badge-accent !px-3 !py-1.5 !text-sm">
              {skill.name}
              <button
                onClick={() => onChange({ skills: skills.filter(s => s.id !== skill.id) })}
                className="rounded-full p-0.5 opacity-70 hover:opacity-100"
                aria-label={`Remove ${skill.name}`}
              >
                <CloseIcon size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map(name => (
            <button key={name} onClick={() => add(name)} className="badge cursor-pointer transition-colors hover:border-[var(--accent)]">
              + {name}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

function ProjectsEditor({ items, onChange }: { items: Project[]; onChange: (items: Project[]) => void }) {
  const update = (id: string, patch: Partial<Project>) => onChange(items.map(item => (item.id === id ? { ...item, ...patch } : item)))

  return (
    <section className="space-y-3">
      <SectionHeader title="Projects" addLabel="Add project" onAdd={() => onChange([...items, newProject()])} />
      {items.length === 0 && <EmptyNote>Optional. Great for developers, designers and career changers.</EmptyNote>}
      {items.map(item => (
        <ItemCard key={item.id} label="project" onRemove={() => onChange(items.filter(i => i.id !== item.id))}>
          <div className="grid grid-cols-1 gap-3 pr-6 sm:grid-cols-2">
            <TextField label="Project name" value={item.name} onChange={e => update(item.id, { name: e.target.value })} />
            <TextField label="Link" value={item.link} placeholder="github.com/you/project" onChange={e => update(item.id, { link: e.target.value })} />
          </div>
          <TextArea label="What it does and what you achieved" rows={3} value={item.details} hint="One line per bullet." onChange={e => update(item.id, { details: e.target.value })} />
        </ItemCard>
      ))}
    </section>
  )
}

function CertificationsEditor({ items, onChange }: { items: Certification[]; onChange: (items: Certification[]) => void }) {
  const update = (id: string, patch: Partial<Certification>) => onChange(items.map(item => (item.id === id ? { ...item, ...patch } : item)))

  return (
    <section className="space-y-3">
      <SectionHeader title="Certifications" addLabel="Add certification" onAdd={() => onChange([...items, newCertification()])} />
      {items.length === 0 && <EmptyNote>Optional. Licenses and courses recruiters can verify.</EmptyNote>}
      {items.map(item => (
        <ItemCard key={item.id} label="certification" onRemove={() => onChange(items.filter(i => i.id !== item.id))}>
          <div className="grid grid-cols-1 gap-3 pr-6 sm:grid-cols-3">
            <TextField label="Name" className="sm:col-span-3" value={item.name} onChange={e => update(item.id, { name: e.target.value })} />
            <TextField label="Issuer" className="sm:col-span-2" value={item.issuer} onChange={e => update(item.id, { issuer: e.target.value })} />
            <TextField label="Year" value={item.date} placeholder="2024" onChange={e => update(item.id, { date: e.target.value })} />
          </div>
        </ItemCard>
      ))}
    </section>
  )
}

function LanguagesEditor({ items, onChange }: { items: Language[]; onChange: (items: Language[]) => void }) {
  const update = (id: string, patch: Partial<Language>) => onChange(items.map(item => (item.id === id ? { ...item, ...patch } : item)))

  return (
    <section className="space-y-3">
      <SectionHeader title="Languages" addLabel="Add language" onAdd={() => onChange([...items, newLanguage()])} />
      {items.length === 0 && <EmptyNote>Optional.</EmptyNote>}
      {items.map(item => (
        <ItemCard key={item.id} label="language" onRemove={() => onChange(items.filter(i => i.id !== item.id))}>
          <div className="grid grid-cols-1 gap-3 pr-6 sm:grid-cols-2">
            <TextField label="Language" value={item.name} placeholder="Spanish" onChange={e => update(item.id, { name: e.target.value })} />
            <TextField label="Level" value={item.level} placeholder="Fluent" onChange={e => update(item.id, { level: e.target.value })} />
          </div>
        </ItemCard>
      ))}
    </section>
  )
}

const EXTRA_SUGGESTIONS = ['Awards', 'Volunteering', 'Publications', 'Interests', 'References']

/** Sections of the user's own: awards, volunteering, publications... Each line becomes a bullet. */
function ExtraSectionsEditor({ items, onChange }: { items: ExtraSection[]; onChange: (items: ExtraSection[]) => void }) {
  const update = (id: string, patch: Partial<ExtraSection>) => onChange(items.map(item => (item.id === id ? { ...item, ...patch } : item)))
  const addTitled = (title: string) => onChange([...items, { ...newExtraSection(), title }])
  const unused = EXTRA_SUGGESTIONS.filter(title => !items.some(item => item.title.toLowerCase() === title.toLowerCase()))

  return (
    <section className="space-y-3">
      <SectionHeader title="Custom sections" addLabel="Add custom section" onAdd={() => onChange([...items, newExtraSection()])} />
      {items.length === 0 && <EmptyNote>Optional. Add anything else a recruiter should see.</EmptyNote>}

      {items.map(item => (
        <ItemCard key={item.id} label="section" onRemove={() => onChange(items.filter(i => i.id !== item.id))}>
          <div className="pr-6">
            <TextField label="Section title" value={item.title} placeholder="Awards" onChange={e => update(item.id, { title: e.target.value })} />
          </div>
          <TextArea label="Content" rows={4} value={item.details} hint="One line per bullet." onChange={e => update(item.id, { details: e.target.value })} />
        </ItemCard>
      ))}

      {unused.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {unused.map(title => (
            <button key={title} type="button" onClick={() => addTitled(title)} className="badge cursor-pointer transition-colors hover:border-[var(--accent)]">
              + {title}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
