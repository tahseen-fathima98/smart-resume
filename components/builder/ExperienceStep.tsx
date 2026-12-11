'use client'
import AiAssist from '@/components/ai/AiAssist'
import { TextArea, TextField } from '@/components/ui/Field'
import { EmptyNote, ItemCard, SectionHeader } from '@/components/ui/ItemCard'
import { newExperience } from '@/lib/resumeData'
import type { Experience, ResumeData } from '@/lib/types'
import EditorLayout from './EditorLayout'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

export default function ExperienceStep({ resume, onChange }: Props) {
  const items = resume.experiences
  const setItems = (experiences: Experience[]) => onChange({ experiences })
  const update = (id: string, patch: Partial<Experience>) => setItems(items.map(item => (item.id === id ? { ...item, ...patch } : item)))

  return (
    <EditorLayout resume={resume}>
      <section className="space-y-3">
        <SectionHeader title="Work experience" addLabel="Add experience" onAdd={() => setItems([...items, newExperience()])} />
        {items.length === 0 && <EmptyNote>No experience added yet. Internships and freelance work count too.</EmptyNote>}

        {items.map(item => (
          <ItemCard key={item.id} label="experience" onRemove={() => setItems(items.filter(i => i.id !== item.id))}>
            <div className="grid grid-cols-1 gap-3 pr-6 sm:grid-cols-2">
              <TextField label="Job title" value={item.role} placeholder="Senior Engineer" onChange={e => update(item.id, { role: e.target.value })} />
              <TextField label="Company" value={item.company} placeholder="Acme Inc., Austin" onChange={e => update(item.id, { company: e.target.value })} />
            </div>
            <TextField label="Dates" value={item.date} placeholder="Jan 2022 - Present" hint="Use the same format for every role." onChange={e => update(item.id, { date: e.target.value })} />
            <TextArea
              label="Achievements"
              rows={5}
              value={item.details}
              placeholder={'One achievement per line, starting with an action verb\nCut page load time by 40%'}
              hint="Each line becomes a bullet. Lead with a verb and add a number where you can."
              onChange={e => update(item.id, { details: e.target.value })}
            />
            <AiAssist
              actions={['improve', 'impact', 'grammar', 'shorten', 'from-notes', 'feedback']}
              original={item.details}
              kind="achievements"
              context={{ title: resume.title, role: item.role, company: item.company, skills: resume.skills.map(skill => skill.name) }}
              // Bullets written from notes are added to what is already there; every other task replaces it.
              onApply={(text, task) => update(item.id, { details: task === 'from-notes' && item.details.trim() ? [item.details.trim(), text].join('\n') : text })}
            />
          </ItemCard>
        ))}
      </section>
    </EditorLayout>
  )
}
