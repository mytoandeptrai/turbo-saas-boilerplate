import { cn } from '@workspace/ui/lib/utils'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

const HUBS = [
  {
    key: 'scholarships',
    href: appPaths.scholarships.href,
    title: 'Học bổng & Chi phí thực',
    caption: 'Châu Âu, Mỹ, Úc, Canada, châu Á',
  },
  {
    key: 'visa-pathways',
    href: appPaths.visaPathways.href,
    title: 'Visa & Lộ trình Working Holiday',
    caption: '462, tìm việc, định cư, đầu tư',
  },
  {
    key: 'labor-export',
    href: appPaths.laborExport.href,
    title: 'Xuất khẩu lao động',
    caption: 'Chương trình, đơn hàng, tra cứu công ty',
  },
] as const

export type Hub = (typeof HUBS)[number]['key']

/** Top-level switch between the portal's hubs. */
export function HubSwitcher({ active }: { active: Hub }) {
  return (
    <nav aria-label="Chuyên mục" className="grid gap-2 sm:grid-cols-3">
      {HUBS.map((hub) => (
        <Link
          key={hub.key}
          href={hub.href}
          aria-current={hub.key === active ? 'page' : undefined}
          className={cn(
            'rounded-lg border px-4 py-3 transition-colors',
            hub.key === active
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-stone-200 bg-[#FAF9F6] text-slate-700 hover:border-slate-400',
          )}
        >
          <span className="block text-sm font-semibold">{hub.title}</span>
          <span
            className={cn(
              'block text-xs',
              hub.key === active ? 'text-slate-300' : 'text-slate-500',
            )}
          >
            {hub.caption}
          </span>
        </Link>
      ))}
    </nav>
  )
}
