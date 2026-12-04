import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'

import { FUNDING_LABELS } from '@/features/scholarships/format'

import type { FundingType, MatchCategory, Scholarship } from '@/features/scholarships/format'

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
  OPEN: { label: 'Open', tone: 'positive' },
  APPROACHING_DEADLINE: { label: 'Approaching deadline', tone: 'warning' },
  CLOSED: { label: 'Closed', tone: 'muted' },
}

export function ApplicationStatusBadge({ status }: { status: Scholarship['applicationStatus'] }) {
  return <ToneBadge tone={STATUS[status].tone}>{STATUS[status].label}</ToneBadge>
}

const MATCH: Record<MatchCategory, { label: string; tone: keyof typeof TONES }> = {
  SAFETY: { label: 'Safety', tone: 'positive' },
  TARGET: { label: 'Target', tone: 'warning' },
  REACH: { label: 'Reach', tone: 'critical' },
}

export function MatchCategoryBadge({ category }: { category: MatchCategory | null }) {
  if (!category) return <span className="text-muted-foreground">—</span>
  return <ToneBadge tone={MATCH[category].tone}>{MATCH[category].label}</ToneBadge>
}

export function FundingTypeBadge({ fundingType }: { fundingType: FundingType }) {
  return (
    <ToneBadge tone={fundingType === 'FULL_RIDE' ? 'positive' : 'neutral'}>
      {FUNDING_LABELS[fundingType]}
    </ToneBadge>
  )
}
