import { useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

import { $api } from '@/lib/api'
import { invalidateByPath, queryClient } from '@/lib/react-query'

/** How often the status is read again while a sync is queued or running */
const POLL_MS = 2000

/**
 * The sync status of a business and the "Sync now" action. The API only queues the
 * sync, so the status is polled until the worker is done; the lists are then reloaded.
 */
export function useSaSync(businessId: string) {
  const t = useTranslations('seller.revenue.sync')
  const options = $api.queryOptions('get', '/api/marketplace/seller/businesses/{businessId}/sync', {
    params: { path: { businessId } },
  })
  const status = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/sync',
    { params: { path: { businessId } } },
    { refetchInterval: (query) => (query.state.data?.syncing ? POLL_MS : false) },
  )
  const request = $api.useMutation('post', '/api/marketplace/seller/businesses/{businessId}/sync', {
    // The answer says `syncing: true`. Keeping it starts the polling at once, so a sync
    // that ends before the first status read is still seen to end.
    onSuccess: (queued) => {
      queryClient.setQueryData(options.queryKey, queued)
    },
  })

  const syncing = status.data?.syncing ?? false
  const failed = Boolean(status.data?.syncError)
  const wasSyncing = useRef({ businessId, syncing })
  useEffect(() => {
    const previous = wasSyncing.current
    wasSyncing.current = { businessId, syncing }
    if (previous.businessId !== businessId || !previous.syncing || syncing) return
    if (failed) toast.error(t('failed'))
    else toast.success(t('done'))
    void invalidateByPath('/api/marketplace/seller/businesses')
  }, [businessId, syncing, failed, t])

  return {
    status: status.data,
    syncing: syncing || request.isPending,
    syncNow: () => request.mutate({ params: { path: { businessId } } }),
  }
}
