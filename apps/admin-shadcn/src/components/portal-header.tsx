import { Button } from '@workspace/ui/components/button'
import { GraduationCapIcon } from 'lucide-react'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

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
          href={appPaths.scholarships.href}
          className="flex items-center gap-2 text-sm font-semibold text-slate-900"
        >
          <GraduationCapIcon className="size-5" aria-hidden />
          Du học minh bạch
        </Link>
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
