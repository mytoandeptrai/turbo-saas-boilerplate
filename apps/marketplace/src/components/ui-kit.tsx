'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Label } from '@workspace/ui/components/label'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { cn } from '@workspace/ui/lib/utils'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { errorMessage } from '@/lib/api'
import { shorten } from '@/lib/format'

import type { ComponentProps, ReactNode } from 'react'

export function PageHeader({
  title,
  description,
  actions,
}: Readonly<{ title: string; description?: string; actions?: ReactNode }>) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/** Loading, error and empty states for a query; renders children once there is data */
export function QueryState({
  query,
  isEmpty,
  emptyLabel,
  children,
}: Readonly<{
  query: { isPending: boolean; error: unknown; refetch: () => unknown }
  isEmpty?: boolean
  emptyLabel?: string
  children: ReactNode
}>) {
  const t = useTranslations('common')
  if (query.isPending) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-2/3" />
      </div>
    )
  }
  if (query.error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm"
      >
        <span>
          {t('loadFailed')}: {errorMessage(query.error)}
        </span>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          {t('retry')}
        </Button>
      </div>
    )
  }
  if (isEmpty) {
    return (
      <div className="rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground">
        {emptyLabel ?? t('empty')}
      </div>
    )
  }
  return children
}

export function StatCard({
  label,
  value,
  hint,
}: Readonly<{ label: string; value: ReactNode; hint?: ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-normal text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tabular-nums">{value}</div>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  )
}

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
  if (!source) return null
  return (
    <Badge variant="outline" title={t(`${source}.hint`)}>
      {t(`${source}.label`)}
    </Badge>
  )
}

/** Truncated address or hash with copy-to-clipboard */
export function Mono({ value, full = false }: Readonly<{ value: string | null; full?: boolean }>) {
  const t = useTranslations('common')
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="text-muted-foreground">—</span>
  return (
    <button
      type="button"
      title={value}
      aria-label={`${t('copy')} ${value}`}
      className="inline-flex max-w-full items-center gap-1 rounded font-mono text-xs hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        })
      }}
    >
      <span className={full ? 'break-all text-left' : 'truncate'}>
        {full ? value : shorten(value)}
      </span>
      {copied ? (
        <CheckIcon className="size-3 shrink-0 text-emerald-600" />
      ) : (
        <CopyIcon className="size-3 shrink-0 opacity-50" />
      )}
    </button>
  )
}

export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30',
        className,
      )}
      {...props}
    />
  )
}

export function FormField({
  label,
  hint,
  htmlFor,
  children,
  className,
}: Readonly<{
  label: string
  hint?: string
  htmlFor: string
  children: ReactNode
  className?: string
}>) {
  return (
    <div className={cn('grid gap-1.5 [&_select]:w-full', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export function Pager({
  page,
  hasMore,
  total,
  onPage,
}: Readonly<{ page: number; hasMore: boolean; total: number; onPage: (page: number) => void }>) {
  const t = useTranslations('common')
  if (page === 1 && !hasMore) return null
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{t('totalItems', { count: total })}</span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('previous')}
        </Button>
        <span className="tabular-nums">{t('page', { page })}</span>
        <Button variant="outline" size="sm" disabled={!hasMore} onClick={() => onPage(page + 1)}>
          {t('next')}
        </Button>
      </div>
    </div>
  )
}

export function JsonBlock({ value, className }: Readonly<{ value: unknown; className?: string }>) {
  return (
    <pre
      className={cn(
        'max-h-80 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed',
        className,
      )}
    >
      {typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
    </pre>
  )
}
