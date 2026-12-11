'use client'
import { Fragment } from 'react'
import { CheckIcon } from '@/components/ui/Icons'
import type { Step } from './steps'

type Props = {
  steps: Step[]
  currentIndex: number
  /** Highest step the user has reached; earlier steps are shown as done. */
  reachedIndex: number
  /** Highest step that can be clicked. Defaults to the reached step. */
  unlockedIndex?: number
  onSelect: (index: number) => void
}

export default function ProgressBar({ steps, currentIndex, reachedIndex, unlockedIndex = reachedIndex, onSelect }: Props) {
  const current = steps[currentIndex]
  const next = steps[currentIndex + 1]

  return (
    <div className="mb-8">
      {/* Phones: one slim segmented bar. Each segment opens its step once it is unlocked. */}
      <ol className="flex gap-1 sm:hidden" aria-label="Progress">
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex
          const filled = index <= Math.max(reachedIndex, currentIndex)
          return (
            <li key={step.id} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(index)}
                disabled={index > unlockedIndex}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Step ${index + 1}: ${step.title}`}
                className="block w-full py-2 disabled:cursor-not-allowed"
              >
                <span
                  className="block h-1.5 rounded-full transition-colors"
                  style={{ background: isCurrent ? 'var(--accent)' : filled ? 'color-mix(in srgb, var(--accent) 45%, transparent)' : 'var(--border)' }}
                />
              </button>
            </li>
          )
        })}
      </ol>

      <ol className="hidden items-center pb-1 sm:flex">
        {steps.map((step, index) => {
          const isCurrent = index === currentIndex
          const isDone = index < reachedIndex && !isCurrent
          const canVisit = index <= unlockedIndex
          return (
            <Fragment key={step.id}>
              <li className="flex flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onSelect(index)}
                  disabled={!canVisit}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="flex flex-col items-center gap-1.5 disabled:cursor-not-allowed"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors"
                    style={{
                      background: isCurrent ? 'var(--accent)' : isDone ? 'var(--accent-soft)' : 'var(--bg-muted)',
                      color: isCurrent ? '#fff' : isDone ? 'var(--accent-text)' : 'var(--text-faint)',
                      border: isCurrent ? '1px solid transparent' : '1px solid var(--border)',
                      boxShadow: isCurrent ? 'var(--ring)' : undefined
                    }}
                  >
                    {isDone ? <CheckIcon size={14} strokeWidth={3} /> : index + 1}
                  </span>
                  <span
                    className="hidden text-[11px] font-medium sm:block"
                    style={{ color: isCurrent ? 'var(--text)' : 'var(--text-faint)' }}
                  >
                    {step.title}
                  </span>
                </button>
              </li>
              {index < steps.length - 1 && (
                <li
                  aria-hidden="true"
                  className="mx-1.5 mb-5 h-px flex-1 sm:mx-2"
                  style={{ background: index < reachedIndex ? 'var(--accent)' : 'var(--border)', minWidth: '1.25rem' }}
                />
              )}
            </Fragment>
          )
        })}
      </ol>

      <div className="mt-4 sm:mt-6">
        <p className="flex items-center justify-between gap-3 text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--text-faint)' }}>
          <span>Step {currentIndex + 1} of {steps.length}</span>
          {next && <span className="normal-case tracking-normal sm:hidden">Next: {next.title}</span>}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
          {current.title}
        </h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>{current.description}</p>
      </div>
    </div>
  )
}
