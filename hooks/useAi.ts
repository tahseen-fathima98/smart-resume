'use client'
import { useCallback, useEffect, useState } from 'react'
import type { AiRequest, AiResponse, AiStatus } from '@/lib/ai'

const CONSENT_KEY = 'smart-resume:ai-consent:v1'

let availability: Promise<boolean> | null = null

/** Asks the server once whether AI writing help is switched on. */
function loadAvailability(): Promise<boolean> {
  availability ??= fetch('/api/ai', { cache: 'no-store' })
    .then(res => (res.ok ? (res.json() as Promise<AiStatus>) : { available: false }))
    .then(status => status.available)
    .catch(() => false)
  return availability
}

/** True or false once known; null while the first check is still running. */
export function useAiAvailable(): boolean | null {
  const [available, setAvailable] = useState<boolean | null>(null)
  useEffect(() => {
    let active = true
    loadAvailability().then(value => active && setAvailable(value))
    return () => {
      active = false
    }
  }, [])
  return available
}

/** Whether the user has accepted that the text they send is processed by the AI provider. */
export function useAiConsent(): [boolean, () => void] {
  const [consented, setConsented] = useState(false)

  useEffect(() => {
    try {
      setConsented(window.localStorage.getItem(CONSENT_KEY) === 'yes')
    } catch {
      // Without storage the notice simply shows again next time.
    }
  }, [])

  const accept = useCallback(() => {
    setConsented(true)
    try {
      window.localStorage.setItem(CONSENT_KEY, 'yes')
    } catch {
      // Consent still applies for this visit.
    }
  }, [])

  return [consented, accept]
}

/** Runs one AI task. Rejects with a message that is safe to show to the user. */
export async function requestAi(request: AiRequest): Promise<AiResponse> {
  let res: Response
  try {
    res = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) })
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.')
  }

  const body = (await res.json().catch(() => null)) as (Partial<AiResponse> & { error?: string }) | null
  if (!res.ok || !body?.text) throw new Error(body?.error || 'The AI could not help with that. Please try again.')
  return { text: body.text, notes: body.notes ?? [] }
}
