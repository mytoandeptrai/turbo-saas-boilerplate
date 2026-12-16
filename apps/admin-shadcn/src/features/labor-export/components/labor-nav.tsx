import { cn } from '@workspace/ui/lib/utils'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

const SECTIONS = [
  { key: 'programs', href: appPaths.laborExport.href, label: 'Chương trình' },
  { key: 'jobOrders', href: appPaths.laborExport.jobOrders.href, label: 'Đơn hàng' },
  { key: 'agencies', href: appPaths.laborExport.agencies.href, label: 'Tra cứu công ty' },
] as const

export type LaborSection = (typeof SECTIONS)[number]['key']

/** Tabs between the three parts of the overseas-employment section. */
export function LaborNav({ active }: { active: LaborSection }) {
  return (
    <nav aria-label="Xuất khẩu lao động" className="flex flex-wrap gap-2 text-sm">
      {SECTIONS.map((section) => (
        <Link
          key={section.key}
          href={section.href}
          aria-current={section.key === active ? 'page' : undefined}
          className={cn(
            'rounded-full border px-4 py-1.5 font-medium transition-colors',
            section.key === active
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-stone-200 bg-white text-slate-700 hover:border-slate-400',
          )}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  )
}

/** Shown on every page of the section: what the site does and does not do. */
export function LaborDisclaimer() {
  return (
    <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <p className="font-semibold">Chúng tôi chỉ cung cấp thông tin</p>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>
          Trang không tuyển dụng, không nhận hồ sơ, không thu tiền và không môi giới. Mỗi mục đều
          dẫn về trang gốc để bạn tự liên hệ.
        </li>
        <li>
          Chỉ doanh nghiệp có giấy phép của Bộ Nội vụ mới được đưa người lao động đi làm việc ở nước
          ngoài. Hãy kiểm tra giấy phép tại Cục Quản lý lao động ngoài nước (dolab.gov.vn) trước khi
          nộp bất kỳ khoản tiền nào.
        </li>
      </ul>
    </aside>
  )
}
