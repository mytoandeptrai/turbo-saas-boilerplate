'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { OrdersTable } from '@/components/orders-table'
import { TablePageHeader } from '@/components/table-page-header'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useAdvanceOrder } from '@/features/seller/hooks/use-advance-order'
import { $api } from '@/lib/api'

import type { ConfirmAction } from '@/components/confirm-dialog'

const NEXT_STATUS = { paid_tobeshipped: 'shipped', shipped: 'completed' } as const

export function SellerOrdersPage() {
  const t = useTranslations('seller.orders')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const tn = useTranslations('seller.nav')
  const tc = useTranslations('common')
  const { business } = useSeller()
  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/orders',
    { params: { path: { businessId: business.id } } },
  )
  const advance = useAdvanceOrder()

  const orders = data?.data ?? []

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('orders')}
        description={orders.length > 0 ? tc('totalRecords', { count: orders.length }) : undefined}
      />

      <OrdersTable
        showCustomer
        data={orders}
        isLoading={isLoading}
        emptyText={t('empty')}
        actions={(order) => {
          const next =
            order.status === 'paid_tobeshipped' || order.status === 'shipped'
              ? NEXT_STATUS[order.status]
              : null
          return next ? (
            <Button
              size="sm"
              disabled={advance.isPending}
              onClick={() => {
                const key = next === 'shipped' ? 'markShipped' : 'markCompleted'
                setConfirm({
                  title: tf(`${key}.title`),
                  description: tf(`${key}.description`, { orderNo: order.orderNo }),
                  confirmLabel: t(`mark.${next}`),
                  onConfirm: (close) =>
                    advance.mutate(
                      { params: { path: { orderId: order.id } }, body: { status: next } },
                      { onSuccess: close },
                    ),
                })
              }}
            >
              {t(`mark.${next}`)}
            </Button>
          ) : null
        }}
      />

      <ConfirmDialog
        action={confirm}
        pending={advance.isPending}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}
