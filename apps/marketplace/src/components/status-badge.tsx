'use client'

import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'
import { useTranslations } from 'next-intl'

import { features } from '@/config/features'

const STATUS_STYLE: Record<string, string> = {
  active: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  approved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  settled: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  completed: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  shipped: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  paid_tobeshipped: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  payment_pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  draft: 'bg-muted text-muted-foreground',
  init: 'bg-muted text-muted-foreground',
  not_charged: 'bg-muted text-muted-foreground',
  hidden: 'bg-destructive/15 text-destructive',
  suspended: 'bg-destructive/15 text-destructive',
  rejected: 'bg-destructive/15 text-destructive',
  cancelled: 'bg-destructive/15 text-destructive',
  failed: 'bg-destructive/15 text-destructive',
}

export function StatusBadge({ status }: Readonly<{ status: string }>) {
  const t = useTranslations('status')
  return (
    <Badge variant="secondary" className={cn('border-transparent', STATUS_STYLE[status])}>
      {t.has(status) ? t(status) : status}
    </Badge>
  )
}

export function SourceBadge({ source }: Readonly<{ source: string | null }>) {
  const t = useTranslations('source')
  // Every listing is first-party while third-party sourcing is switched off
  if (!source || !features.sourcing) return null
  return (
    <Badge variant="outline" title={t(`${source}.hint`)}>
      {t(`${source}.label`)}
    </Badge>
  )
}
