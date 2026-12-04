import { cn } from '@workspace/ui/lib/utils'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

const HUBS = [
  {
    key: 'scholarships',
    href: appPaths.scholarships.href,
    title: 'Scholarship & Net Cost Intelligence',
    caption: 'EU, US, AU, CA, Asia',
  },
  {
    key: 'visa-pathways',
    href: appPaths.visaPathways.href,
    title: 'Global Visa & Working Holiday Pathways',
    caption: '462, Job Seeker, PR, Investment',
  },
] as const

export type Hub = (typeof HUBS)[number]['key']

/** Top-level switch between the two study-abroad hubs. */
export function HubSwitcher({ active }: { active: Hub }) {
  return (
    <nav aria-label="Hub" className="grid gap-2 sm:grid-cols-2">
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
