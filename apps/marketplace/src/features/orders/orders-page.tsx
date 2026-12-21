'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'

import { OrderCard } from '@/components/order-card'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { useCancelOrder } from '@/features/orders/hooks/use-cancel-order'
import { usePayOrder } from '@/features/orders/hooks/use-pay-order'
import { $api } from '@/lib/api'

function Orders() {
  const t = useTranslations('orders')
  const query = $api.useQuery('get', '/api/marketplace/orders')
  const pay = usePayOrder()
  const cancel = useCancelOrder()
  const busy = pay.isPending || cancel.isPending

  return (
    <>
      <TablePageHeader title={t('title')} description={t('description')} />
      <QueryState query={query} isEmpty={query.data?.data.length === 0} emptyLabel={t('empty')}>
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data?.data.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              actions={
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
          ))}
        </div>
      </QueryState>
    </>
  )
}

export function OrdersPage() {
  return <Orders />
}
