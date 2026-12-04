import { NextResponse } from 'next/server'

import type { NextProxy, ProxyConfig, NextRequest } from 'next/server'

/** Portal sections open to visitors; every other page needs a session */
const PUBLIC_SECTIONS = ['/scholarships', '/programs', '/visa-pathways']

export function isPublicPath(pathname: string): boolean {
  return (
    pathname === '/' ||
    PUBLIC_SECTIONS.some((section) => pathname === section || pathname.startsWith(`${section}/`))
  )
}

export const proxy: NextProxy = (request: NextRequest) => {
  const token = request.cookies.get('token')?.value
  const { pathname } = request.nextUrl

  if (!token && !isPublicPath(pathname)) {
    const loginUrl = new URL(`/login?redirectTo=${encodeURIComponent(pathname)}`, request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config: ProxyConfig = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|login|register).*)'],
}
