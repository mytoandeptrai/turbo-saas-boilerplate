'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { AuthGuard } from '@/components/auth-guard'
import { OrderCard } from '@/components/order-card'
import { PageHeader, QueryState } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'

function Orders() {
  const t = useTranslations('orders')
  const query = api.useQuery('get', '/api/marketplace/orders')
  const pay = api.useMutation('post', '/api/marketplace/orders/{id}/pay')
  const cancel = api.useMutation('post', '/api/marketplace/orders/{id}/cancel')
  const busy = pay.isPending || cancel.isPending
  const options = (message: string) => ({
    onSuccess: () => {
      toast.success(message)
      void invalidate('/api/marketplace/orders', '/api/marketplace/transactions')
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  })

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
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
                      onClick={() =>
                        cancel.mutate(
                          { params: { path: { id: order.id } } },
                          options(t('cancelled')),
                        )
                      }
                    >
                      {t('cancel')}
                    </Button>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        pay.mutate({ params: { path: { id: order.id } } }, options(t('paid')))
                      }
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

export default function OrdersPage() {
  return (
    <AuthGuard>
      <Orders />
    </AuthGuard>
  )
}
