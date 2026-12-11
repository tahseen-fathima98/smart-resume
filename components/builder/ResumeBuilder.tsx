'use client'
import { useCallback, useEffect, useState } from 'react'
import SaveStatus from '@/components/ui/SaveStatus'
import { useResumeDraft } from '@/hooks/useResumeDraft'
import { useResumeList } from '@/hooks/useResumeList'
import { isResumeEmpty, resumeFromParsed } from '@/lib/resumeData'
import type { ResumeData, ResumeSummary } from '@/lib/types'
import AtsStep from './AtsStep'
import DesignStep from './DesignStep'
import EducationStep from './EducationStep'
import ExperienceStep from './ExperienceStep'
import ProfileStep from './ProfileStep'
import ProgressBar from './ProgressBar'
import ResumeSwitcher from './ResumeSwitcher'
import ReviewStep from './ReviewStep'
import SkillsStep from './SkillsStep'
import { STEPS } from './steps'
import UploadStep from './UploadStep'
import WizardLayout from './WizardLayout'

const stepKey = (id: string) => `smart-resume:step:${id}`

function nextBlocker(stepId: string, resume: ResumeData): string | undefined {
  if (stepId === 'profile' && (!resume.name.trim() || !resume.title.trim())) {
    return 'Add your name and professional title to continue.'
  }
  return undefined
}

/** Loads the browser's resumes, then opens one in the editor. Switching resumes remounts the editor. */
export default function ResumeBuilder() {
  const list = useResumeList()

  if (!list.ready || !list.activeId) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'var(--bg)' }}>
        <span className="spinner" style={{ width: '2rem', height: '2rem', borderWidth: 3 }} aria-label="Loading your resumes" />
      </div>
    )
  }

  return <ResumeEditor key={list.activeId} id={list.activeId} resumes={list.resumes} list={list} />
}

type EditorProps = {
  id: string
  resumes: ResumeSummary[]
  list: ReturnType<typeof useResumeList>
}

function ResumeEditor({ id, resumes, list }: EditorProps) {
  const { resume, update, clear, ready, status, saveNow } = useResumeDraft(id, data => list.touch(id, data))
  const [stepIndex, setStepIndex] = useState(0)
  const [reachedIndex, setReachedIndex] = useState(0)

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(stepKey(id)))
      if (Number.isInteger(saved) && saved > 0 && saved < STEPS.length) {
        setStepIndex(saved)
        setReachedIndex(saved)
      }
    } catch {
      // Starting at the first step is a fine fallback.
    }
  }, [id])

  const goTo = useCallback(
    (index: number) => {
      setStepIndex(index)
      setReachedIndex(reached => Math.max(reached, index))
      try {
        window.localStorage.setItem(stepKey(id), String(index))
      } catch {
        // Remembering the step is a convenience only.
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [id]
  )

  const step = STEPS[stepIndex]
  const isLast = stepIndex === STEPS.length - 1
  const change = (patch: Partial<ResumeData>) => update(patch)

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: 'var(--bg)' }}>
        <span className="spinner" style={{ width: '2rem', height: '2rem', borderWidth: 3 }} aria-label="Loading your resume" />
      </div>
    )
  }

  // The list shows the open resume's live name, not the last saved one.
  const liveResumes = resumes.map(item => (item.id === id ? { ...item, name: resume.name, title: resume.title, template: resume.template } : item))

  const switcher = (
    <ResumeSwitcher
      resumes={liveResumes}
      activeId={id}
      onOpen={list.open}
      onCreate={() => void list.create()}
      onDuplicate={() => void saveNow().then(() => list.duplicate(id))}
      onClear={() => {
        if (!window.confirm('Clear everything in this resume? Your template and design choices are kept.')) return
        clear()
        goTo(0)
      }}
      onDelete={() => window.confirm('Delete this resume? This also removes its share link and cannot be undone.') && void list.remove(id)}
    />
  )

  return (
    <WizardLayout
      switcher={switcher}
      status={<SaveStatus status={status} />}
      onPrev={stepIndex > 0 ? () => goTo(stepIndex - 1) : undefined}
      onNext={isLast ? undefined : () => goTo(stepIndex + 1)}
      nextDisabledReason={nextBlocker(step.id, resume)}
      nextLabel={step.id === 'ats' ? 'Finish and preview' : 'Continue'}
    >
      {/* A resume that already has content can be edited from any step; a new one unlocks steps as you go. */}
      <ProgressBar steps={STEPS} currentIndex={stepIndex} reachedIndex={reachedIndex} unlockedIndex={isResumeEmpty(resume) ? reachedIndex : STEPS.length - 1} onSelect={goTo} />

      <div className="fade-in" key={step.id}>
        {step.id === 'upload' && (
          <UploadStep
            current={resume}
            onContinue={() => goTo(stepIndex + 1)}
            // An import replaces the whole resume so no old content lingers.
            onImport={parsed => update(current => resumeFromParsed(parsed, current))}
          />
        )}
        {step.id === 'design' && <DesignStep resume={resume} onChange={change} />}
        {step.id === 'profile' && <ProfileStep resume={resume} onChange={change} />}
        {step.id === 'experience' && <ExperienceStep resume={resume} onChange={change} />}
        {step.id === 'education' && <EducationStep resume={resume} onChange={change} />}
        {step.id === 'skills' && <SkillsStep resume={resume} onChange={change} />}
        {step.id === 'ats' && <AtsStep resume={resume} onChange={change} />}
        {step.id === 'review' && <ReviewStep resumeId={id} resume={resume} saveNow={saveNow} />}
      </div>
    </WizardLayout>
  )
}
