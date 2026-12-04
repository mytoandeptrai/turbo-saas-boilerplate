import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@workspace/ui/components/sidebar'
import { GraduationCapIcon } from 'lucide-react'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { SITE_NAME } from '@/lib/seo/site'

export function SidebarBrand() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" render={<Link href={appPaths.home.href} />}>
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <GraduationCapIcon className="size-4" aria-hidden />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{SITE_NAME}</span>
            <span className="truncate text-xs">Trang quản trị</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
