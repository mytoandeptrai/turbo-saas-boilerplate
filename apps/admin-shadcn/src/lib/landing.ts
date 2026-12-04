import { appPaths } from '@/config/app-paths'
import { hasRequiredRole, ROLES } from '@/lib/rbac'

import type { RoleType } from '@/lib/rbac'

/** Only same-origin paths: "/x", never "//host" or "/\host" */
function isLocalPath(path: string): boolean {
  return /^\/(?![/\\])/.test(path)
}

/**
 * Where to send an account after it signs in: the page it was heading to,
 * else the admin dashboard for admins and the public portal for everyone else.
 */
export function landingPath(role: RoleType | null | undefined, redirectTo?: string | null): string {
  if (redirectTo && isLocalPath(redirectTo)) return redirectTo
  return hasRequiredRole(role, ROLES.ADMIN) ? appPaths.dashboard.href : appPaths.scholarships.href
}

/** `redirectTo` of the current page URL, set by the proxy when it sent a visitor to log in. */
export function currentRedirectTo(): string | null {
  return new URLSearchParams(globalThis.location?.search).get('redirectTo')
}
