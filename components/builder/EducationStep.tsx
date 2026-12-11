'use client'
import { TextField } from '@/components/ui/Field'
import { EmptyNote, ItemCard, SectionHeader } from '@/components/ui/ItemCard'
import { newEducation } from '@/lib/resumeData'
import type { Education, ResumeData } from '@/lib/types'
import EditorLayout from './EditorLayout'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

export default function EducationStep({ resume, onChange }: Props) {
  const items = resume.education
  const setItems = (education: Education[]) => onChange({ education })
  const update = (id: string, patch: Partial<Education>) => setItems(items.map(item => (item.id === id ? { ...item, ...patch } : item)))

  return (
    <EditorLayout resume={resume}>
      <section className="space-y-3">
        <SectionHeader title="Education" addLabel="Add education" onAdd={() => setItems([...items, newEducation()])} />
        {items.length === 0 && <EmptyNote>No education added yet.</EmptyNote>}

        {items.map(item => (
          <ItemCard key={item.id} label="education" onRemove={() => setItems(items.filter(i => i.id !== item.id))}>
            <div className="grid grid-cols-1 gap-3 pr-6 sm:grid-cols-2">
              <TextField label="Degree" value={item.degree} placeholder="B.S. Computer Science" onChange={e => update(item.id, { degree: e.target.value })} />
              <TextField label="School" value={item.school} placeholder="State University" onChange={e => update(item.id, { school: e.target.value })} />
            </div>
            <TextField label="Dates" value={item.date} placeholder="2018 - 2022" onChange={e => update(item.id, { date: e.target.value })} />
          </ItemCard>
        ))}
      </section>
    </EditorLayout>
  )
}
