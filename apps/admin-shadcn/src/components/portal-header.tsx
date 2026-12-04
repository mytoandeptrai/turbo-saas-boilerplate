import { Button } from '@workspace/ui/components/button'
import { GraduationCapIcon } from 'lucide-react'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

export function PortalHeader({ isAdmin }: { isAdmin: boolean }) {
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
        {isAdmin ? (
          <Button
            render={<Link href={appPaths.crawlers.href} />}
            nativeButton={false}
            variant="outline"
            size="sm"
            className="border-stone-300 bg-white text-slate-900 hover:bg-stone-100 hover:text-slate-900"
          >
            Trang quản trị
          </Button>
        ) : (
          <Button
            render={<Link href={appPaths.auth.login.getHref()} />}
            nativeButton={false}
            variant="ghost"
            size="sm"
            className="text-slate-900 hover:bg-stone-200 hover:text-slate-900"
          >
            Đăng nhập quản trị
          </Button>
        )}
      </div>
    </header>
  )
}
