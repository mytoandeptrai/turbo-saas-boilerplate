'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { OrderCard } from '@/components/order-card'
import { QueryState } from '@/components/ui-kit'
import { useSeller } from '@/features/seller/context'
import { api, errorMessage, invalidate } from '@/lib/api'

const NEXT_STATUS = { paid_tobeshipped: 'shipped', shipped: 'completed' } as const

export default function SellerOrdersPage() {
  const t = useTranslations('seller.orders')
  const { business } = useSeller()
  const query = api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/orders', {
    params: { path: { businessId: business.id } },
  })
  const advance = api.useMutation('patch', '/api/marketplace/seller/orders/{orderId}/status')

  return (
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
                      advance.mutate(
                        { params: { path: { orderId: order.id } }, body: { status: next } },
                        {
                          onSuccess: () => {
                            toast.success(t('updated'))
                            void invalidate(
                              '/api/marketplace/seller/businesses/{businessId}/orders',
                            )
                          },
                          onError: (error) => toast.error(errorMessage(error)),
                        },
                      )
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
  )
}
