import { appPaths } from '@/config/app-paths'
import { canOpen } from '@/lib/access'
import { hasRequiredRole, ROLES } from '@/lib/rbac'

import type { RoleType } from '@/lib/rbac'

const PLACEHOLDER_ORIGIN = 'http://local.invalid'

/**
 * The same-origin path a target resolves to, or null when a browser would
 * resolve it to another origin ("//host", "/\\host", "/<tab>/host", ...).
 */
function localPath(target: string): string | null {
  if (!target.startsWith('/')) return null
  let url: URL
  try {
    url = new URL(target, PLACEHOLDER_ORIGIN)
  } catch {
    return null
  }
  return url.origin === PLACEHOLDER_ORIGIN ? `${url.pathname}${url.search}${url.hash}` : null
}

/**
 * Where to send an account after it signs in: the page it was heading to,
 * else the admin dashboard for admins and the public portal for everyone else.
 */
export function landingPath(role: RoleType | null | undefined, redirectTo?: string | null): string {
  const requested = redirectTo ? localPath(redirectTo) : null
  // A page the account cannot open would only show it a 404
  if (requested && canOpen(role, new URL(requested, PLACEHOLDER_ORIGIN).pathname)) return requested
  return hasRequiredRole(role, ROLES.ADMIN) ? appPaths.dashboard.href : appPaths.scholarships.href
}

/** `redirectTo` of the current page URL, set by the proxy when it sent a visitor to log in. */
export function currentRedirectTo(): string | null {
  return new URLSearchParams(globalThis.location?.search).get('redirectTo')
}
