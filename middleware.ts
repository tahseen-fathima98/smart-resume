import { NextResponse, type NextRequest } from 'next/server'

/**
 * Rejects API writes that come from another website. The session cookie is already SameSite=Lax; this is a
 * second layer. It compares the browser's Origin with the Host it asked for, so it works on any port or address.
 */
export function middleware(request: NextRequest) {
  const origin = request.headers.get('origin')
  if (origin && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    let sameHost = false
    try {
      sameHost = new URL(origin).host === request.headers.get('host')
    } catch {
      // A malformed Origin is treated as foreign.
    }
    if (!sameHost) return NextResponse.json({ error: 'Cross-site requests are not allowed.' }, { status: 403 })
  }
  return NextResponse.next()
}

export const config = { matcher: '/api/:path*' }
