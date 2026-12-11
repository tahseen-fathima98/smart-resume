'use client'
import { useEffect, useRef } from 'react'
import Logo from '@/components/ui/Logo'
import { ArrowLeftIcon, ArrowRightIcon } from '@/components/ui/Icons'
import ThemeToggle from '@/components/ui/ThemeToggle'

type Props = {
  children: React.ReactNode
  /** Rendered in the header, e.g. the save indicator. */
  status?: React.ReactNode
  onNext?: () => void
  onPrev?: () => void
  nextLabel?: string
  nextDisabledReason?: string
  /** The "My resumes" menu, shown beside the logo. */
  switcher?: React.ReactNode
}

export default function WizardLayout({ children, status, onNext, onPrev, nextLabel = 'Continue', nextDisabledReason, switcher }: Props) {
  const nextDisabled = Boolean(nextDisabledReason)

  // Alt+Right / Alt+Left move between steps without leaving the keyboard. The latest handlers are kept in a ref.
  const nav = useRef({ onNext, onPrev, nextDisabled })
  nav.current = { onNext, onPrev, nextDisabled }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const { onNext, onPrev, nextDisabled } = nav.current
      if (e.key === 'ArrowRight' && onNext && !nextDisabled) {
        e.preventDefault()
        onNext()
      } else if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault()
        onPrev()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg)' }}>
      <header
        className="no-print sticky top-0 z-30 backdrop-blur"
        style={{ borderBottom: '1px solid var(--border)', background: 'color-mix(in srgb, var(--bg) 85%, transparent)' }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-2.5">
              <Logo size={26} />
              <span className="hidden text-sm font-semibold tracking-tight sm:inline" style={{ color: 'var(--text)' }}>Resumyth</span>
            </div>
            {switcher}
          </div>
          <div className="flex items-center gap-3">
            {status}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="surface p-5 sm:p-8 md:p-10" style={{ boxShadow: 'var(--shadow-md)' }}>
          {children}

          <div
            className="mt-10 flex flex-col-reverse items-stretch justify-between gap-3 pt-6 sm:flex-row sm:items-center"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            {onPrev ? (
              <button onClick={onPrev} className="btn btn-outline" title="Back (Alt + ←)">
                <ArrowLeftIcon /> Back
              </button>
            ) : (
              <span />
            )}

            {onNext && (
              <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
                <button onClick={onNext} disabled={nextDisabled} className="btn btn-primary" title="Continue (Alt + →)">
                  {nextLabel} <ArrowRightIcon />
                </button>
                {nextDisabledReason && (
                  <p className="text-xs" style={{ color: 'var(--text-faint)' }}>{nextDisabledReason}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
