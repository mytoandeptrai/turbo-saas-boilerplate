import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@workspace/ui/components/sidebar'
import Link from 'next/link'

import { BrandLogo } from '@/components/brand-logo'
import { appPaths } from '@/config/app-paths'
import { SITE_NAME } from '@/lib/seo/site'

export function SidebarBrand() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" render={<Link href={appPaths.home.href} />}>
          <BrandLogo className="size-8" />
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{SITE_NAME}</span>
            <span className="truncate text-xs">Trang quản trị</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
