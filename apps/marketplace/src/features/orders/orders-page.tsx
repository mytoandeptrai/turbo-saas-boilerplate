'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { OrdersTable } from '@/components/orders-table'
import { TablePageHeader } from '@/components/table-page-header'
import { useCancelOrder } from '@/features/orders/hooks/use-cancel-order'
import { usePayOrder } from '@/features/orders/hooks/use-pay-order'
import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'

export function OrdersPage() {
  const t = useTranslations('orders')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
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
                onClick={() =>
                  setConfirm({
                    title: tf('cancelOrder.title'),
                    description: tf('cancelOrder.description', { orderNo: order.orderNo }),
                    confirmLabel: tf('cancelOrder.confirm'),
                    cancelLabel: tf('cancelOrder.keep'),
                    destructive: true,
                    onConfirm: (close) =>
                      cancel.mutate({ params: { path: { id: order.id } } }, { onSuccess: close }),
                  })
                }
              >
                {t('cancel')}
              </Button>
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  setConfirm({
                    title: tf('payOrder.title'),
                    description: tf('payOrder.description', {
                      orderNo: order.orderNo,
                      amount: formatUsdc(order.total),
                    }),
                    confirmLabel: t('pay'),
                    onConfirm: (close) =>
                      pay.mutate({ params: { path: { id: order.id } } }, { onSuccess: close }),
                  })
                }
              >
                {t('pay')}
              </Button>
            </>
          ) : null
        }
      />

      <ConfirmDialog action={confirm} pending={busy} onClose={() => setConfirm(null)} />
    </div>
  )
}
