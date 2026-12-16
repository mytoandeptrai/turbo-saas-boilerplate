import { notFound, redirect } from 'next/navigation'

import { AppShell } from '@/components/app-shell'
import { appPaths } from '@/config/app-paths'
import { hasRequiredRole, ROLES } from '@/lib/rbac'
import { NO_INDEX } from '@/lib/seo/site'
import { getServerUser } from '@/lib/server-user'

import type { Metadata } from 'next'

export const metadata: Metadata = NO_INDEX

/**
 * Admin console: signed-in ADMIN accounts only. Visitors are sent to the
 * login page; other roles get a 404 so the console is not disclosed.
 * The API enforces the same role on every admin endpoint.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser()
  if (!user) redirect(appPaths.auth.login.getHref())
  if (!hasRequiredRole(user.role, ROLES.ADMIN)) notFound()

  return <AppShell user={user}>{children}</AppShell>
}
