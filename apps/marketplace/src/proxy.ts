import { NextResponse } from 'next/server'

import { appPaths } from '@/config/app-paths'

import type { NextProxy, ProxyConfig, NextRequest } from 'next/server'

/** The storefront is public; only the account, seller and admin areas need a session */
export const proxy: NextProxy = (request: NextRequest) => {
  const token = request.cookies.get('token')?.value
  const { pathname, search } = request.nextUrl

  if (!token) {
    const loginUrl = new URL(appPaths.auth.login.getHref(`${pathname}${search}`), request.url)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config: ProxyConfig = {
  matcher: ['/orders/:path*', '/wallet/:path*', '/seller/:path*', '/admin/:path*'],
}
