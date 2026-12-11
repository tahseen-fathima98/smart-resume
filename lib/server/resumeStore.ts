import { randomUUID } from 'crypto'
import { normalizeResume } from '../resumeData'
import type { ResumeData, ResumeRecord, ResumeSummary } from '../types'
import { getDb, persistDb } from './db'

type ResumeRow = {
  id: string
  data: string
  share_id: string | null
  created_at: string
  updated_at: string
}

/** Ids come from the browser, so only plain, reasonably short tokens are accepted. */
export const isValidResumeId = (id: unknown): id is string => typeof id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(id)

function rowToRecord(row: ResumeRow): ResumeRecord {
  return {
    id: row.id,
    data: normalizeResume(JSON.parse(row.data)),
    shareId: row.share_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  }
}

async function query(where: string, params: string[], limit?: number): Promise<ResumeRecord[]> {
  const db = await getDb()
  const stmt = db.prepare(`SELECT id, data, share_id, created_at, updated_at FROM resumes WHERE ${where} ORDER BY updated_at DESC${limit ? ` LIMIT ${limit}` : ''}`)
  const records: ResumeRecord[] = []
  try {
    stmt.bind(params)
    while (stmt.step()) records.push(rowToRecord(stmt.getAsObject() as unknown as ResumeRow))
  } finally {
    stmt.free()
  }
  return records
}

const summarize = ({ id, data, shareId, updatedAt }: ResumeRecord): ResumeSummary => ({
  id,
  name: data.name,
  title: data.title,
  template: data.template,
  shareId,
  updatedAt
})

/** Every resume this browser session owns, newest first. */
export async function listResumes(sessionId: string): Promise<ResumeSummary[]> {
  return (await query('session_id = ?', [sessionId])).map(summarize)
}

export async function getResume(sessionId: string, id: string): Promise<ResumeRecord | null> {
  return (await query('session_id = ? AND id = ?', [sessionId, id], 1))[0] ?? null
}

export async function getResumeByShareId(shareId: string): Promise<ResumeRecord | null> {
  return (await query('share_id = ?', [shareId], 1))[0] ?? null
}

/**
 * Creates or updates one of the session's resumes. A resume that exists under another session is
 * never touched, so an id can not be used to overwrite someone else's work.
 * Returns null in that case.
 */
export async function saveResume(sessionId: string, id: string, input: unknown): Promise<ResumeRecord | null> {
  const db = await getDb()
  const data: ResumeData = normalizeResume(input)
  const payload = JSON.stringify(data)
  const now = new Date().toISOString()

  const owned = await getResume(sessionId, id)
  if (owned) {
    db.run('UPDATE resumes SET data = ?, updated_at = ? WHERE id = ? AND session_id = ?', [payload, now, id, sessionId])
    persistDb(db)
    return { ...owned, data, updatedAt: now }
  }

  const taken = db.exec('SELECT 1 FROM resumes WHERE id = ?', [id])
  if (taken.length > 0 && taken[0].values.length > 0) return null

  db.run('INSERT INTO resumes (id, session_id, data, share_id, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?)', [id, sessionId, payload, now, now])
  persistDb(db)
  return { id, data, shareId: null, createdAt: now, updatedAt: now }
}

/** Creates a new resume with a server-generated id. */
export function createResume(sessionId: string, input: unknown): Promise<ResumeRecord | null> {
  return saveResume(sessionId, randomUUID(), input)
}

/** Deletes one resume, and with it any share link. Returns false when it was not found. */
export async function deleteResume(sessionId: string, id: string): Promise<boolean> {
  if (!(await getResume(sessionId, id))) return false
  const db = await getDb()
  db.run('DELETE FROM resumes WHERE id = ? AND session_id = ?', [id, sessionId])
  persistDb(db)
  return true
}

/** Returns the resume's share id, creating one on first use. */
export async function ensureShareId(sessionId: string, id: string): Promise<string | null> {
  const record = await getResume(sessionId, id)
  if (!record) return null
  if (record.shareId) return record.shareId

  const db = await getDb()
  const shareId = randomUUID().replace(/-/g, '').slice(0, 20)
  db.run('UPDATE resumes SET share_id = ? WHERE id = ? AND session_id = ?', [shareId, id, sessionId])
  persistDb(db)
  return shareId
}
