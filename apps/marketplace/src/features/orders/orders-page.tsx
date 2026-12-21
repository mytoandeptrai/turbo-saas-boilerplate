'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'

import { OrdersTable } from '@/components/orders-table'
import { TablePageHeader } from '@/components/table-page-header'
import { useCancelOrder } from '@/features/orders/hooks/use-cancel-order'
import { usePayOrder } from '@/features/orders/hooks/use-pay-order'
import { $api } from '@/lib/api'

export function OrdersPage() {
  const t = useTranslations('orders')
  const { data, isLoading } = $api.useQuery('get', '/api/marketplace/orders')
  const pay = usePayOrder()
  const cancel = useCancelOrder()
  const busy = pay.isPending || cancel.isPending

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader title={t('title')} description={t('description')} />

      <OrdersTable
        data={data?.data ?? []}
        isLoading={isLoading}
        emptyText={t('empty')}
        actions={(order) =>
          order.status === 'payment_pending' ? (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => cancel.mutate({ params: { path: { id: order.id } } })}
              >
                {t('cancel')}
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() => pay.mutate({ params: { path: { id: order.id } } })}
              >
                {t('pay')}
              </Button>
            </>
          ) : null
        }
      />
    </div>
  )
}
