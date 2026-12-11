'use client'
import { useMemo, useState } from 'react'
import AiAssist from '@/components/ai/AiAssist'
import { CheckIcon, PlusIcon } from '@/components/ui/Icons'
import { getAtsReport, matchJobDescription, type Check } from '@/lib/ats'
import { newSkill } from '@/lib/resumeData'
import type { ResumeData } from '@/lib/types'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

const GROUPS: Check['group'][] = ['Parsing', 'Content', 'Impact']
const GROUP_NOTES: Record<Check['group'], string> = {
  Parsing: 'Can a system read your details correctly?',
  Content: 'Is everything recruiters expect here?',
  Impact: 'Do your achievements stand out?'
}

export default function AtsStep({ resume, onChange }: Props) {
  const report = useMemo(() => getAtsReport(resume), [resume])
  const [jobDescription, setJobDescription] = useState('')
  const match = useMemo(() => matchJobDescription(resume, jobDescription), [resume, jobDescription])

  const addSkill = (name: string) => {
    if (resume.skills.some(s => s.name.toLowerCase() === name.toLowerCase())) return
    onChange({ skills: [...resume.skills, newSkill(name)] })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Resume checklist</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Updates live. Go back to any step to fix an item.</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-semibold tabular-nums tracking-tight" style={{ color: 'var(--accent-text)' }}>{report.score}%</p>
            <p className="text-xs" style={{ color: 'var(--text-faint)' }}>{report.wordCount} words</p>
          </div>
        </div>

        <ProgressTrack value={report.score} label="Resume score" />

        <div className="mt-6 space-y-6">
          {GROUPS.map(group => (
            <div key={group}>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>
                {group} · {GROUP_NOTES[group]}
              </p>
              <ul className="space-y-2">
                {report.checks.filter(check => check.group === group).map(check => (
                  <li key={check.id} className="surface flex items-start gap-3 p-3.5">
                    <span
                      className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full"
                      style={check.passed ? { background: 'var(--success-soft)', color: 'var(--success)' } : { background: 'var(--warn-soft)', color: 'var(--warn-text)' }}
                    >
                      {check.passed ? <CheckIcon size={12} strokeWidth={3} /> : <span className="text-xs font-bold">!</span>}
                    </span>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>{check.label}</p>
                      {!check.passed && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{check.hint}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-5 rounded-lg p-3 text-xs leading-relaxed" style={{ background: 'var(--bg-muted)', color: 'var(--text-muted)' }}>
          Built in for every template: standard section headings, real selectable text (no images or tables), and no skill bars,
          so the PDF you download parses cleanly in applicant tracking systems.
        </p>
      </section>

      <section>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Match a job description</h3>
        <p className="mb-3 text-sm" style={{ color: 'var(--text-muted)' }}>
          Paste the posting you are applying to. We compare its keywords with your resume, the same way recruiters&apos; software does.
        </p>
        <textarea
          className="textarea"
          rows={6}
          value={jobDescription}
          onChange={e => setJobDescription(e.target.value)}
          placeholder="Paste the job description here…"
          aria-label="Job description"
        />

        {jobDescription.trim().length >= 40 && (
          <div className="mt-4">
            <AiAssist
              actions={['tailor-summary']}
              original={resume.summary}
              kind="paragraph"
              context={{
                title: resume.title,
                summary: resume.summary,
                skills: resume.skills.map(skill => skill.name),
                experiences: resume.experiences.map(exp => ({ role: exp.role, company: exp.company, date: exp.date, details: exp.details })),
                jobDescription
              }}
              onApply={summary => onChange({ summary })}
            />
          </div>
        )}

        {match && (
          <div className="mt-5 space-y-4">
            <div className="flex items-end justify-between">
              <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>Keyword match</p>
              <p className="text-2xl font-semibold tabular-nums" style={{ color: 'var(--accent-text)' }}>{match.score}%</p>
            </div>
            <ProgressTrack value={match.score} label="Keyword match" />

            {match.missing.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium" style={{ color: 'var(--text-faint)' }}>
                  Missing from your resume. Add the ones you genuinely have.
                </p>
                <div className="flex flex-wrap gap-2">
                  {match.missing.map(keyword => (
                    <button key={keyword} onClick={() => addSkill(keyword)} className="badge badge-warn cursor-pointer" title="Add to skills">
                      <PlusIcon size={11} /> {keyword}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {match.matched.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-medium" style={{ color: 'var(--text-faint)' }}>Already covered</p>
                <div className="flex flex-wrap gap-2">
                  {match.matched.map(keyword => (
                    <span key={keyword} className="badge badge-success">{keyword}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {!match && jobDescription.trim().length > 0 && (
          <p className="mt-3 text-xs" style={{ color: 'var(--text-faint)' }}>Paste a longer excerpt to see a match.</p>
        )}
      </section>
    </div>
  )
}

function ProgressTrack({ value, label }: { value: number; label: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--bg-muted)' }} role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${value}%`, background: 'var(--accent)' }} />
    </div>
  )
}
