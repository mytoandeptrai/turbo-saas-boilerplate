import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'

import { CATEGORY_LABELS, quotaStatus, VERDICTS } from '@/features/visa-pathways/format'

import type { Tone, Verdict, VisaCategory, VisaPathway } from '@/features/visa-pathways/format'

const TONES: Record<Tone, string> = {
  positive: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  muted: 'border-stone-200 bg-stone-100 text-stone-600',
  critical: 'border-rose-200 bg-rose-50 text-rose-800',
  neutral: 'border-stone-200 bg-[#FAF9F6] text-slate-700',
}

function ToneBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <Badge variant="outline" className={cn('font-medium whitespace-nowrap', TONES[tone])}>
      {children}
    </Badge>
  )
}

export function QuotaStatusBadge({ pathway }: { pathway: VisaPathway }) {
  const { label, tone } = quotaStatus(pathway)
  return <ToneBadge tone={tone}>{label}</ToneBadge>
}

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return <ToneBadge tone={VERDICTS[verdict].tone}>{VERDICTS[verdict].label}</ToneBadge>
}

export function CategoryBadge({ category }: { category: VisaCategory }) {
  return <ToneBadge tone="neutral">{CATEGORY_LABELS[category]}</ToneBadge>
}
