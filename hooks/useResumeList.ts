'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createId } from '@/lib/id'
import type { ResumeData, ResumeRecord, ResumeSummary } from '@/lib/types'

const ACTIVE_KEY = 'smart-resume:active'

const readActive = () => {
  try {
    return window.localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}
const writeActive = (id: string) => {
  try {
    window.localStorage.setItem(ACTIVE_KEY, id)
  } catch {
    // Remembering the last resume is a convenience only.
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store', ...init })
    return res.ok ? ((await res.json()) as T) : null
  } catch {
    return null
  }
}

const json = (method: string, body?: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })

const summaryOf = (record: ResumeRecord): ResumeSummary => ({
  id: record.id,
  name: record.data.name,
  title: record.data.title,
  template: record.data.template,
  shareId: record.shareId,
  updatedAt: record.updatedAt
})

/**
 * The browser's list of resumes and which one is open. Creating, duplicating and deleting go to
 * the server; the open resume is remembered so a refresh returns to it.
 */
export function useResumeList() {
  const [resumes, setResumes] = useState<ResumeSummary[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  const open = useCallback((id: string) => {
    writeActive(id)
    setActiveId(id)
  }, [])

  const create = useCallback(
    async (data?: ResumeData): Promise<string> => {
      const created = await request<{ resume: ResumeRecord }>('/api/resumes', json('POST', data ? { data } : {}))
      // If the server is unreachable the resume still works offline under a locally made id.
      const id = created?.resume.id ?? createId()
      if (created) setResumes(current => [summaryOf(created.resume), ...current])
      open(id)
      return id
    },
    [open]
  )

  // React Strict Mode runs effects twice in development; loading (and possibly creating the first
  // resume) must happen exactly once.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const load = async () => {
      const listed = await request<{ resumes: ResumeSummary[] }>('/api/resumes')
      const list = listed?.resumes ?? []
      setResumes(list)

      const remembered = readActive()
      if (remembered && (list.some(item => item.id === remembered) || !listed)) {
        open(remembered)
      } else if (list.length > 0) {
        open(list[0].id)
      } else {
        await create()
      }
      setReady(true)
    }
    load()
  }, [create, open])

  const duplicate = useCallback(
    async (id: string) => {
      const source = await request<{ resume: ResumeRecord }>(`/api/resumes/${id}`)
      if (source) await create(source.resume.data)
    },
    [create]
  )

  const remove = useCallback(
    async (id: string) => {
      await request(`/api/resumes/${id}`, json('DELETE'))
      try {
        window.localStorage.removeItem(`smart-resume:draft:v3:${id}`)
      } catch {
        // Nothing to clear if storage is blocked.
      }
      const remaining = resumes.filter(item => item.id !== id)
      setResumes(remaining)
      if (id === activeId) {
        if (remaining.length > 0) open(remaining[0].id)
        else await create()
      }
    },
    [activeId, create, open, resumes]
  )

  /** Keeps the list's name, title and time current as the open resume is edited. */
  const touch = useCallback((id: string, data: ResumeData) => {
    setResumes(current => {
      const entry: Partial<ResumeSummary> = { name: data.name, title: data.title, template: data.template, updatedAt: new Date().toISOString() }
      const existing = current.find(item => item.id === id)
      return existing ? [{ ...existing, ...entry }, ...current.filter(item => item.id !== id)] : [{ id, shareId: null, ...entry } as ResumeSummary, ...current]
    })
  }, [])

  return { resumes, activeId, ready, open, create, duplicate, remove, touch }
}
