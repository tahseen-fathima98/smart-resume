'use client'
import { useEffect, useState } from 'react'
import { MonitorIcon, MoonIcon, SunIcon } from './Icons'

type Choice = 'system' | 'light' | 'dark'
const ORDER: Choice[] = ['system', 'light', 'dark']
const LABELS: Record<Choice, string> = { system: 'Match system', light: 'Light', dark: 'Dark' }

const systemTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

function readChoice(): Choice {
  try {
    const stored = localStorage.getItem('theme')
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

function apply(choice: Choice) {
  const theme = choice === 'system' ? systemTheme() : choice
  document.documentElement.setAttribute('data-theme', theme)
  document.documentElement.style.colorScheme = theme
}

/** Defaults to the operating system's light or dark setting and follows it live; the user can pin light or dark. */
export default function ThemeToggle() {
  const [choice, setChoice] = useState<Choice>('system')

  useEffect(() => {
    setChoice(readChoice())
  }, [])

  // While following the system, react when the OS switches (for example automatic day/night).
  useEffect(() => {
    if (choice !== 'system') return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => apply('system')
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [choice])

  const cycle = () => {
    const next = ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length]
    try {
      if (next === 'system') localStorage.removeItem('theme')
      else localStorage.setItem('theme', next)
    } catch {
      // The theme still applies for this visit if storage is blocked.
    }
    apply(next)
    setChoice(next)
  }

  const label = `Theme: ${LABELS[choice]}. Click for ${LABELS[ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length]]}`
  return (
    <button onClick={cycle} className="btn btn-ghost !p-2" aria-label={label} title={label}>
      {choice === 'system' ? <MonitorIcon size={18} /> : choice === 'dark' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
    </button>
  )
}
