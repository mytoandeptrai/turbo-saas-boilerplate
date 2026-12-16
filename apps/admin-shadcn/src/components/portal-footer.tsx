import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { SITE_NAME } from '@/lib/seo/site'

const LINK = 'text-slate-600 hover:text-slate-900'

export function PortalFooter() {
  return (
    <footer className="mt-12 border-t border-stone-200 bg-[#FAF9F6]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 text-sm">
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href={appPaths.scholarships.href} className={LINK}>
            {appPaths.scholarships.label}
          </Link>
          <Link href={appPaths.programs.href} className={LINK}>
            {appPaths.programs.label}
          </Link>
          <Link href={appPaths.visaPathways.href} className={LINK}>
            {appPaths.visaPathways.label}
          </Link>
          <Link href={appPaths.laborExport.href} className={LINK}>
            {appPaths.laborExport.label}
          </Link>
          <Link href={appPaths.about.href} className={LINK}>
            {appPaths.about.label}
          </Link>
          <Link href={appPaths.contact.href} className={LINK}>
            {appPaths.contact.label}
          </Link>
          <Link href={appPaths.privacy.href} className={LINK}>
            {appPaths.privacy.label}
          </Link>
          <Link href={appPaths.terms.href} className={LINK}>
            {appPaths.terms.label}
          </Link>
        </nav>
        <p className="max-w-3xl text-xs text-slate-500">
          Thông tin trên {SITE_NAME} chỉ để tham khảo, không phải tư vấn pháp lý hay tài chính. Hãy
          đối chiếu với trang chính thức của đơn vị cấp học bổng và cơ quan di trú trước khi nộp hồ
          sơ.
        </p>
      </div>
    </footer>
  )
}
