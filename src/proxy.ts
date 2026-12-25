import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/**
 * Pages that need a signed-in user. The real gate is the server-side session
 * check in the (app) route group layout; this only saves a render and sends
 * the visitor back to where they were after signing in.
 */
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/ideas',
  '/builder',
  '/products',
  '/websites',
  '/marketing',
  '/assistant',
  '/learning',
  '/projects',
  '/plan',
  '/settings',
  '/command-center',
  '/admin',
  '/dev',
]

const SESSION_COOKIES = ['better-auth.session_token', '__Secure-better-auth.session_token']

export function proxy(request: NextRequest) {
  // Skip middleware for API routes, static files, and Next.js internals
  if (
    request.nextUrl.pathname.startsWith('/api/') ||
    request.nextUrl.pathname.startsWith('/_next/') ||
    request.nextUrl.pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  const pathname = request.nextUrl.pathname
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )

  if (isProtected) {
    const hasSession = SESSION_COOKIES.some((name) => request.cookies.get(name)?.value)
    if (!hasSession) {
      const url = request.nextUrl.clone()
      url.pathname = '/auth/sign-in'
      url.search = ''
      url.searchParams.set('redirectTo', pathname)
      return NextResponse.redirect(url)
    }
  }

  // Copy the requested path onto the request so the server-side gate can build
  // the redirectTo link. It is always overwritten, never taken from the client.
  const headers = new Headers(request.headers)
  headers.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers } })
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
