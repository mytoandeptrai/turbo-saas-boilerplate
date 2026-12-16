import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { ToneBadge } from '@/features/labor-export/components/labor-badges'
import { Row } from '@/features/labor-export/components/program-card'
import {
  AGENCY_CHECKS,
  closingDate,
  countryName,
  formatAges,
  SOURCE_TYPES,
} from '@/features/labor-export/format'

import type { LaborJobOrder } from '@/features/labor-export/format'

export function JobOrderCard({ order }: { order: LaborJobOrder }) {
  const source = SOURCE_TYPES[order.sourceType]
  const check = AGENCY_CHECKS[order.agencyCheck.check]
  const closing = closingDate(order)

  return (
    <article className="relative flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-5 transition-colors hover:border-slate-400">
      <header className="space-y-2">
        <p className="text-xs tracking-wide text-slate-500 uppercase">
          {[countryName(order.country), order.location].filter(Boolean).join(' · ')}
        </p>
        <h3 className="text-lg leading-snug font-semibold text-slate-900">
          <Link
            href={appPaths.laborExport.jobOrders.getHref(order.id)}
            className="after:absolute after:inset-0 hover:underline hover:underline-offset-4"
          >
            {order.title}
          </Link>
        </h3>
        <div className="flex flex-wrap gap-2">
          {order.expired && <ToneBadge tone="critical">Đã hết hạn</ToneBadge>}
          <ToneBadge tone={source.tone}>{source.label}</ToneBadge>
          {order.sourceType === 'THIRD_PARTY' && (
            <ToneBadge tone={check.tone}>{check.label}</ToneBadge>
          )}
        </div>
      </header>
      <dl className="space-y-1.5">
        <Row label="Thu nhập">{order.salary ?? 'Không nêu'}</Row>
        <Row label="Độ tuổi">{formatAges(order.minAge, order.maxAge)}</Row>
        <Row label="Giới tính">{order.gender ?? 'Không nêu'}</Row>
        <Row label={closing?.label ?? 'Hạn nộp hồ sơ'}>{closing?.value ?? 'Không nêu'}</Row>
      </dl>
      <p className="mt-auto text-xs text-slate-500">Nguồn: {order.sourceName}</p>
    </article>
  )
}
