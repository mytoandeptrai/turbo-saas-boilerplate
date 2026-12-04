import { Separator } from '@workspace/ui/components/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@workspace/ui/components/sidebar'

import { AppSidebar } from '@/components/app-sidebar'
import { DynamicBreadcrumb } from '@/components/breadcrumb'
import { UserProvider } from '@/components/user-provider'

import type { StoredUser } from '@/lib/token'

/** Signed-in chrome: sidebar, breadcrumb header and the page area. */
export function AppShell({ user, children }: { user: StoredUser; children: React.ReactNode }) {
  return (
    <UserProvider user={user}>
      <SidebarProvider className="min-w-0">
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
              />
              <DynamicBreadcrumb />
            </div>
          </header>
          <main id="main-content" className="flex flex-1 flex-col">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </UserProvider>
  )
}
