import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'

import type { Tone } from '@/features/labor-export/format'

const TONES: Record<Tone, string> = {
  positive: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  critical: 'border-rose-200 bg-rose-50 text-rose-800',
  neutral: 'border-stone-200 bg-[#FAF9F6] text-slate-700',
}

export function ToneBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <Badge variant="outline" className={cn('font-medium whitespace-nowrap', TONES[tone])}>
      {children}
    </Badge>
  )
}
