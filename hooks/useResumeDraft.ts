'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createEmptyResume, normalizeResume } from '@/lib/resumeData'
import type { ResumeData, ResumeRecord } from '@/lib/types'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'local-only'

const storageKey = (id: string) => `smart-resume:draft:v3:${id}`
const LOCAL_DEBOUNCE_MS = 250
const SERVER_DEBOUNCE_MS = 900

type StoredDraft = { data: ResumeData; savedAt: number }

function readLocalDraft(id: string): StoredDraft | null {
  try {
    const raw = window.localStorage.getItem(storageKey(id))
    if (!raw) return null
    const parsed = JSON.parse(raw) as { data?: unknown; savedAt?: unknown }
    return { data: normalizeResume(parsed.data), savedAt: Number(parsed.savedAt) || 0 }
  } catch {
    return null
  }
}

function writeLocalDraft(id: string, data: ResumeData): void {
  try {
    window.localStorage.setItem(storageKey(id), JSON.stringify({ data, savedAt: Date.now() } satisfies StoredDraft))
  } catch {
    // Storage can be full or blocked; the server copy still protects the data.
  }
}

async function fetchServerRecord(id: string): Promise<ResumeRecord | null> {
  try {
    const res = await fetch(`/api/resumes/${id}`, { cache: 'no-store' })
    if (!res.ok) return null
    return ((await res.json()) as { resume: ResumeRecord | null }).resume
  } catch {
    return null
  }
}

/**
 * Owns one resume being edited and keeps it safe.
 *
 * - Every change is written to localStorage almost immediately, so a refresh never loses work.
 * - Changes are then synced to the server (debounced, one request at a time, always sending the
 *   latest state) so the resume follows the browser session and can be shared.
 * - When the tab is hidden or closed, any unsent change is flushed with a keepalive request.
 * - On load, whichever copy (local or server) was saved most recently wins.
 */
export function useResumeDraft(id: string, onSaved?: (data: ResumeData) => void) {
  const [resume, setResume] = useState<ResumeData>(createEmptyResume)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('idle')

  const latest = useRef(resume)
  const dirty = useRef(false)
  const inFlight = useRef<Promise<boolean> | null>(null)
  const queued = useRef(false)
  const localTimer = useRef<ReturnType<typeof setTimeout>>()
  const serverTimer = useRef<ReturnType<typeof setTimeout>>()
  const onSavedRef = useRef(onSaved)
  onSavedRef.current = onSaved

  const url = `/api/resumes/${id}`

  const pushToServer = useCallback((): Promise<boolean> => {
    if (inFlight.current) {
      queued.current = true
      return inFlight.current
    }

    const run = async (): Promise<boolean> => {
      let ok = true
      do {
        queued.current = false
        dirty.current = false
        setStatus('saving')
        try {
          const res = await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: latest.current })
          })
          if (!res.ok) throw new Error(`Save failed with ${res.status}`)
          onSavedRef.current?.(latest.current)
        } catch {
          ok = false
          dirty.current = true
          break
        }
      } while (queued.current)

      setStatus(ok ? 'saved' : 'local-only')
      return ok
    }

    inFlight.current = run().finally(() => {
      inFlight.current = null
    })
    return inFlight.current
  }, [url])

  // Initial load: reconcile the local draft with the server copy.
  useEffect(() => {
    let cancelled = false

    const hydrate = async () => {
      const local = readLocalDraft(id)
      const server = await fetchServerRecord(id)
      if (cancelled) return

      const serverTime = server ? Date.parse(server.updatedAt) : 0
      if (local && local.savedAt > serverTime) {
        setResume(local.data)
        latest.current = local.data
        dirty.current = true
      } else if (server) {
        setResume(server.data)
        latest.current = server.data
        writeLocalDraft(id, server.data)
      }
      setReady(true)
    }

    hydrate()
    return () => {
      cancelled = true
    }
  }, [id])

  // Persist on change.
  useEffect(() => {
    latest.current = resume
    if (!ready || !dirty.current) return

    clearTimeout(localTimer.current)
    clearTimeout(serverTimer.current)
    localTimer.current = setTimeout(() => writeLocalDraft(id, resume), LOCAL_DEBOUNCE_MS)
    serverTimer.current = setTimeout(() => void pushToServer(), SERVER_DEBOUNCE_MS)
    setStatus('saving')

    return () => {
      clearTimeout(localTimer.current)
      clearTimeout(serverTimer.current)
    }
  }, [resume, ready, pushToServer, id])

  // Never lose the last few keystrokes when the tab is hidden or closed, and retry after reconnecting.
  useEffect(() => {
    const flush = () => {
      if (!dirty.current) return
      writeLocalDraft(id, latest.current)
      void fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: latest.current }),
        keepalive: true
      }).then(
        res => {
          if (res.ok) dirty.current = false
        },
        () => undefined
      )
    }
    const onVisibility = () => document.visibilityState === 'hidden' && flush()
    const onOnline = () => dirty.current && void pushToServer()

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', flush)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('online', onOnline)
    }
  }, [pushToServer, id, url])

  const update = useCallback((change: Partial<ResumeData> | ((current: ResumeData) => ResumeData)) => {
    dirty.current = true
    setResume(current => (typeof change === 'function' ? change(current) : { ...current, ...change }))
  }, [])

  /** Empties this resume (the id, share link and design choices stay). */
  const clear = useCallback(() => {
    const current = latest.current
    update({ ...createEmptyResume(), template: current.template, design: current.design, custom: current.custom, canvas: current.canvas, photo: '' })
  }, [update])

  /** Saves immediately and resolves once the server has the latest version. */
  const saveNow = useCallback(async (): Promise<boolean> => {
    clearTimeout(serverTimer.current)
    writeLocalDraft(id, latest.current)
    return pushToServer()
  }, [pushToServer, id])

  return { resume, update, clear, ready, status, saveNow }
}
