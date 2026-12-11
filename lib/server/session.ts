import { randomUUID } from 'crypto'
import { cookies, headers } from 'next/headers'

const SESSION_COOKIE = 'sr_session'
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

/** Anonymous per-browser identity. The cookie is what ties a browser to its saved resume. */
export async function getOrCreateSessionId(): Promise<string> {
  const cookieStore = await cookies()
  const existing = cookieStore.get(SESSION_COOKIE)?.value
  if (existing) return existing

  // Only mark the cookie Secure when the page is really served over https. A Secure cookie is dropped by
  // browsers on plain http (for example a LAN address like http://192.168.1.5:4000), which would lose saved resumes.
  const https = (await headers()).get('x-forwarded-proto')?.split(',')[0].trim() === 'https'

  const sessionId = randomUUID()
  cookieStore.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: https,
    maxAge: ONE_YEAR_SECONDS,
    path: '/'
  })
  return sessionId
}
