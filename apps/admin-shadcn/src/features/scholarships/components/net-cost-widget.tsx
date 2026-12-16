'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { useState } from 'react'

import { formatMoney } from '@/features/scholarships/format'
import { $api } from '@/lib/api'

const DEFAULT_CURRENCY = 'VND'

interface Segment {
  label: string
  amount: number
  className: string
}

function StackedBar({
  title,
  segments,
  scale,
  currency,
}: {
  title: string
  segments: Segment[]
  scale: number
  currency: string
}) {
  const total = segments.reduce((sum, segment) => sum + segment.amount, 0)

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-700">{title}</span>
        <span className="text-slate-900 tabular-nums">{formatMoney(total, currency)}</span>
      </div>
      <div className="flex h-7 overflow-hidden rounded-md bg-stone-100">
        {segments
          .filter((segment) => segment.amount > 0)
          .map((segment) => (
            <div
              key={segment.label}
              className={segment.className}
              style={{ width: `${(segment.amount / scale) * 100}%` }}
              title={`${segment.label}: ${formatMoney(segment.amount, currency)}`}
            />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-sm ${segment.className}`} />
            {segment.label}{' '}
            <span className="tabular-nums">{formatMoney(segment.amount, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface NetCostWidgetProps {
  programId: string
  scholarshipId?: string
}

/** Yearly tuition and living cost against total aid, with the resulting out-of-pocket amount. */
export function NetCostWidget({ programId, scholarshipId }: NetCostWidgetProps) {
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY)

  const { data, isLoading, isError } = $api.useQuery('get', '/api/programs/{id}/net-cost', {
    params: {
      path: { id: programId },
      query: { currency, ...(scholarshipId && { scholarshipId }) },
    },
  })

  // VND is always shown beside the original currency; this reuses the cached
  // default request unless another display currency is selected
  const { data: vndData } = $api.useQuery('get', '/api/programs/{id}/net-cost', {
    params: {
      path: { id: programId },
      query: { currency: DEFAULT_CURRENCY, ...(scholarshipId && { scholarshipId }) },
    },
  })
  const vnd = vndData?.selected

  if (isError) {
    return <p className="text-sm text-rose-700">Không tính được chi phí thực.</p>
  }
  if (isLoading || !data) {
    return <Skeleton className="h-56 w-full" />
  }

  const { selected, local, program, supportedCurrencies } = data
  const scale = Math.max(
    selected.annualTuition + selected.annualLivingCost,
    selected.annualTotalAid,
    1,
  )
  const years = program.durationMonths / 12

  return (
    <section
      aria-label="Chi tiết chi phí thực"
      className="space-y-5 rounded-xl border border-stone-200 bg-[#FAF9F6] p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-semibold text-slate-900">Chi phí thực mỗi năm</h3>
          <p className="text-sm text-slate-600">
            Học phí + sinh hoạt phí − giá trị học bổng
            {data.scholarship ? ` (${data.scholarship.title})` : ' (tự túc)'}
          </p>
        </div>
        <Select
          items={supportedCurrencies.map((code) => ({ value: code, label: code }))}
          value={currency}
          onValueChange={(value) => setCurrency(value ?? DEFAULT_CURRENCY)}
        >
          <SelectTrigger aria-label="Loại tiền hiển thị" className="w-24 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {supportedCurrencies.map((code) => (
              <SelectItem key={code} value={code}>
                {code}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <StackedBar
        title="Tổng chi phí học"
        currency={selected.currency}
        scale={scale}
        segments={[
          { label: 'Học phí', amount: selected.annualTuition, className: 'bg-slate-700' },
          { label: 'Sinh hoạt phí', amount: selected.annualLivingCost, className: 'bg-slate-400' },
        ]}
      />
      <StackedBar
        title="Tổng hỗ trợ"
        currency={selected.currency}
        scale={scale}
        segments={[
          {
            label: 'Miễn học phí',
            amount: selected.annualTuitionWaiver,
            className: 'bg-emerald-600',
          },
          {
            label: 'Trợ cấp sinh hoạt',
            amount: selected.annualStipend,
            className: 'bg-emerald-400',
          },
        ]}
      />

      <div className="grid gap-4 border-t border-stone-200 pt-4 sm:grid-cols-2">
        <div>
          <p className="text-xs tracking-wide text-slate-500 uppercase">Tự chi trả / năm</p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">
            {formatMoney(selected.annualOutOfPocket, selected.currency)}
          </p>
          {/* Always pair the original currency with VND, whatever is selected */}
          {[local, vnd]
            .filter(
              (breakdown, index, all) =>
                breakdown !== undefined &&
                breakdown.currency !== selected.currency &&
                all.findIndex((other) => other?.currency === breakdown.currency) === index,
            )
            .map((breakdown) => (
              <p key={breakdown!.currency} className="text-sm text-slate-600 tabular-nums">
                {breakdown!.currency === local.currency ? 'Tiền gốc: ' : 'Quy đổi VND: '}
                {formatMoney(breakdown!.annualOutOfPocket, breakdown!.currency)}
              </p>
            ))}
          {selected.annualSurplus > 0 && (
            <p className="text-sm text-emerald-700 tabular-nums">
              Hỗ trợ vượt chi phí {formatMoney(selected.annualSurplus, selected.currency)}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs tracking-wide text-slate-500 uppercase">
            Toàn chương trình ({years % 1 === 0 ? years : years.toFixed(1)} năm)
          </p>
          <p className="text-2xl font-semibold text-slate-900 tabular-nums">
            {formatMoney(Math.max(selected.totalNetCost, 0), selected.currency)}
          </p>
        </div>
      </div>
    </section>
  )
}
