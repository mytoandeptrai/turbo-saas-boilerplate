import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'

import { FUNDING_LABELS, formatMatchReason } from '@/features/scholarships/format'

import type {
  FundingType,
  MatchCategory,
  MatchReason,
  Scholarship,
} from '@/features/scholarships/format'

const TONES = {
  positive: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  muted: 'border-stone-200 bg-stone-100 text-stone-600',
  critical: 'border-rose-200 bg-rose-50 text-rose-800',
  neutral: 'border-stone-200 bg-[#FAF9F6] text-slate-700',
} as const

function ToneBadge({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <Badge variant="outline" className={cn('font-medium whitespace-nowrap', TONES[tone])}>
      {children}
    </Badge>
  )
}

const STATUS: Record<
  Scholarship['applicationStatus'],
  { label: string; tone: keyof typeof TONES }
> = {
  OPEN: { label: 'Đang mở', tone: 'positive' },
  APPROACHING_DEADLINE: { label: 'Sắp hết hạn', tone: 'warning' },
  CLOSED: { label: 'Đã đóng', tone: 'muted' },
}

export function ApplicationStatusBadge({ status }: { status: Scholarship['applicationStatus'] }) {
  return <ToneBadge tone={STATUS[status].tone}>{STATUS[status].label}</ToneBadge>
}

const MATCH: Record<MatchCategory, { label: string; tone: keyof typeof TONES }> = {
  SAFETY: { label: 'An toàn', tone: 'positive' },
  TARGET: { label: 'Vừa sức', tone: 'warning' },
  REACH: { label: 'Thử thách', tone: 'critical' },
}

export function MatchCategoryBadge({ category }: { category: MatchCategory | null }) {
  if (!category) return <span className="text-muted-foreground">—</span>
  return <ToneBadge tone={MATCH[category].tone}>{MATCH[category].label}</ToneBadge>
}

const REASON_TONES: Record<MatchReason['status'], string> = {
  MET: 'text-emerald-700',
  ADVANTAGE: 'text-emerald-700',
  CLOSE: 'text-amber-700',
  MISSING: 'text-red-700',
}

/** Why a result landed in its match category, one line per judged criterion. */
export function MatchReasons({ reasons }: { reasons: MatchReason[] | undefined }) {
  if (!reasons?.length) return null
  return (
    <ul className="space-y-0.5 text-xs" aria-label="Lý do xếp hạng">
      {reasons.map((reason) => (
        <li key={reason.criterion} className={REASON_TONES[reason.status]}>
          {formatMatchReason(reason)}
        </li>
      ))}
    </ul>
  )
}

export function FundingTypeBadge({ fundingType }: { fundingType: FundingType }) {
  return (
    <ToneBadge tone={fundingType === 'FULL_RIDE' ? 'positive' : 'neutral'}>
      {FUNDING_LABELS[fundingType]}
    </ToneBadge>
  )
}
