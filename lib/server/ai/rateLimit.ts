import { AI_LIMITS } from '../../ai'

// Kept on globalThis for the same reason as the database: Next.js bundles routes separately.
const globalForLimit = globalThis as typeof globalThis & { __aiHits?: Map<string, number[]> }
const hits = (globalForLimit.__aiHits ??= new Map<string, number[]>())

/**
 * A small per-session limit so one browser cannot run up the AI bill. Returns how many seconds to
 * wait when the limit is reached, or 0 when the request is allowed (and counts it).
 */
export function checkRateLimit(sessionId: string, now = Date.now()): number {
  const windowMs = AI_LIMITS.windowMinutes * 60_000
  const recent = (hits.get(sessionId) ?? []).filter(time => now - time < windowMs)

  if (recent.length >= AI_LIMITS.perWindow) {
    hits.set(sessionId, recent)
    return Math.ceil((recent[0] + windowMs - now) / 1000)
  }

  recent.push(now)
  hits.set(sessionId, recent)
  return 0
}
