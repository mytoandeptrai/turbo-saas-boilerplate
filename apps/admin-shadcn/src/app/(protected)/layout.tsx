import { redirect } from 'next/navigation'

import { AppShell } from '@/components/app-shell'
import { appPaths } from '@/config/app-paths'
import { getServerUser } from '@/lib/server-user'

/** Pages for any signed-in account. */
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser()
  if (!user) redirect(appPaths.auth.login.getHref())

  return <AppShell user={user}>{children}</AppShell>
}
