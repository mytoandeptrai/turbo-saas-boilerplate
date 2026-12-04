import { PortalFooter } from '@/components/portal-footer'
import { PortalHeader } from '@/components/portal-header'
import { hasRequiredRole, ROLES } from '@/lib/rbac'
import { getServerUser } from '@/lib/server-user'

/** Public study-abroad portal: no account needed. */
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser()

  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-white">
      <PortalHeader isAdmin={hasRequiredRole(user?.role, ROLES.ADMIN)} isSignedIn={user !== null} />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-7xl min-w-0 flex-1 flex-col pt-4"
      >
        {children}
      </main>
      <PortalFooter />
    </div>
  )
}
