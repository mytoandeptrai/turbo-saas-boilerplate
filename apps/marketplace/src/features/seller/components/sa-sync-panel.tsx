'use client'

import { Button } from '@workspace/ui/components/button'
import { RefreshCwIcon, TriangleAlertIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'

import { useSyncSaTransactions } from '@/features/seller/hooks/use-sync-sa-transactions'
import { $api } from '@/lib/api'

/** When the SA transfers were last read from Signet, the last error, and a manual sync */
export function SaSyncPanel({ businessId }: Readonly<{ businessId: string }>) {
  const t = useTranslations('seller.revenue.sync')
  const format = useFormatter()
  const { data } = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/sync', {
    params: { path: { businessId } },
  })
  const sync = useSyncSaTransactions()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3">
        <p className="text-sm text-muted-foreground">
          {data?.lastSyncedAt
            ? t('lastSynced', {
                time: format.dateTime(new Date(data.lastSyncedAt), {
                  dateStyle: 'medium',
                  timeStyle: 'medium',
                }),
              })
            : t('never')}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={sync.isPending}
          onClick={() => sync.mutate({ params: { path: { businessId } } })}
        >
          <RefreshCwIcon className={sync.isPending ? 'animate-spin' : undefined} />
          {sync.isPending ? t('running') : t('now')}
        </Button>
      </div>
      {data?.syncError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
          <span>{t('error', { reason: data.syncError })}</span>
        </div>
      ) : null}
    </div>
  )
}
