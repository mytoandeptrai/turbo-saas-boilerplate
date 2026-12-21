'use client'

import { Button } from '@workspace/ui/components/button'
import { Skeleton } from '@workspace/ui/components/skeleton'
import { useTranslations } from 'next-intl'

import { getErrorMessage } from '@/lib/api-error'

import type { ReactNode } from 'react'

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
          {t('loadFailed')}: {getErrorMessage(query.error)}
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
