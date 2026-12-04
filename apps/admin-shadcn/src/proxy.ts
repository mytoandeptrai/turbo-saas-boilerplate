import { NextResponse } from 'next/server'

import { isPublicPath } from '@/lib/access'

import type { NextProxy, ProxyConfig, NextRequest } from 'next/server'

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
  matcher: ['/((?!_next/static|_next/image|_vercel|favicon.ico|login|register).*)'],
}
