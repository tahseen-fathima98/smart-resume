/**
 * Small in-memory rate limiter. A browser can throw away its session cookie to look like a new visitor,
 * so limits are also kept per client address and as one global cap per bucket. Kept on globalThis because
 * Next.js bundles each route separately.
 */
const g = globalThis as typeof globalThis & { __limitHits?: Map<string, number[]> }
const hits = (g.__limitHits ??= new Map<string, number[]>())
const MAX_KEYS = 20_000

/** Best-effort client address. Behind a proxy this is the first x-forwarded-for entry; otherwise it is shared. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
  return (forwarded || request.headers.get('x-real-ip') || 'direct').slice(0, 64)
}

/** Counts one hit for `key`. Returns seconds to wait when over `max` per `windowMs`, or 0 when allowed. */
export function hit(key: string, max: number, windowMs: number, now = Date.now()): number {
  const recent = (hits.get(key) ?? []).filter(time => now - time < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return Math.ceil((recent[0] + windowMs - now) / 1000)
  }
  recent.push(now)
  hits.set(key, recent)

  // Keep memory bounded: when the table is large, drop keys with no recent hits.
  if (hits.size > MAX_KEYS) {
    for (const [k, times] of hits) if (!times.some(time => now - time < windowMs)) hits.delete(k)
    if (hits.size > MAX_KEYS) hits.clear()
  }
  return 0
}

/** Applies several limits at once and returns the longest wait (0 = allowed). */
export function hitAll(checks: Array<[key: string, max: number, windowMs: number]>): number {
  return Math.max(0, ...checks.map(([key, max, windowMs]) => hit(key, max, windowMs)))
}
