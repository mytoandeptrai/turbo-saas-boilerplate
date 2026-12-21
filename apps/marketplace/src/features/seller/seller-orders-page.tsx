'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'

import { OrderCard } from '@/components/order-card'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useAdvanceOrder } from '@/features/seller/hooks/use-advance-order'
import { $api } from '@/lib/api'

const NEXT_STATUS = { paid_tobeshipped: 'shipped', shipped: 'completed' } as const

export function SellerOrdersPage() {
  const t = useTranslations('seller.orders')
  const tn = useTranslations('seller.nav')
  const tc = useTranslations('common')
  const { business } = useSeller()
  const query = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/orders', {
    params: { path: { businessId: business.id } },
  })
  const advance = useAdvanceOrder()
  const total = query.data?.data.length ?? 0

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('orders')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
      />
      <QueryState query={query} isEmpty={query.data?.data.length === 0} emptyLabel={t('empty')}>
        <div className="grid gap-4 lg:grid-cols-2">
          {query.data?.data.map((order) => {
            const next =
              order.status === 'paid_tobeshipped' || order.status === 'shipped'
                ? NEXT_STATUS[order.status]
                : null
            return (
              <OrderCard
                key={order.id}
                order={order}
                showCustomer
                actions={
                  next ? (
                    <Button
                      size="sm"
                      disabled={advance.isPending}
                      onClick={() =>
                        advance.mutate({
                          params: { path: { orderId: order.id } },
                          body: { status: next },
                        })
                      }
                    >
                      {t(`mark.${next}`)}
                    </Button>
                  ) : null
                }
              />
            )
          })}
        </div>
      </QueryState>
    </div>
  )
}
