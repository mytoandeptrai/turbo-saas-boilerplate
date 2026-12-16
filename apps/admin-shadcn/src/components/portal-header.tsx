import { Button } from '@workspace/ui/components/button'
import Link from 'next/link'

import { BrandLogo } from '@/components/brand-logo'
import { appPaths } from '@/config/app-paths'
import { SITE_NAME } from '@/lib/seo/site'

interface PortalHeaderProps {
  isAdmin: boolean
  isSignedIn: boolean
}

export function PortalHeader({ isAdmin, isSignedIn }: PortalHeaderProps) {
  const link = isAdmin
    ? { href: appPaths.crawlers.href, label: 'Trang quản trị' }
    : isSignedIn
      ? { href: appPaths.settings.general.href, label: 'Tài khoản' }
      : { href: appPaths.auth.login.getHref(), label: 'Đăng nhập' }

  return (
    <header className="border-b border-stone-200 bg-[#FAF9F6]">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 px-4">
        <Link
          href={appPaths.home.href}
          className="flex items-center gap-2 text-sm font-semibold text-slate-900"
        >
          <BrandLogo className="size-6" />
          {SITE_NAME}
        </Link>
        <nav aria-label="Điều hướng chính" className="mr-auto ml-4 flex items-center gap-4 text-sm">
          <Link href={appPaths.scholarships.href} className="text-slate-600 hover:text-slate-900">
            Học bổng
          </Link>
          <Link href={appPaths.visaPathways.href} className="text-slate-600 hover:text-slate-900">
            Lộ trình visa
          </Link>
          <Link href={appPaths.laborExport.href} className="text-slate-600 hover:text-slate-900">
            Xuất khẩu lao động
          </Link>
        </nav>
        <Button
          render={<Link href={link.href} />}
          nativeButton={false}
          variant="outline"
          size="sm"
          className="border-stone-300 bg-white text-slate-900 hover:bg-stone-100 hover:text-slate-900"
        >
          {link.label}
        </Button>
      </div>
    </header>
  )
}
