'use client'

import { useFormatter, useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'
import { StatusBadge } from '@/components/status-badge'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ReactNode } from 'react'

export function OrderCard({
  order,
  showCustomer = false,
  actions,
}: Readonly<{ order: Schemas['OrderDto']; showCustomer?: boolean; actions?: ReactNode }>) {
  const t = useTranslations('orders')
  const format = useFormatter()

  return (
    <article className="space-y-3 rounded-lg border p-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-medium">{order.orderNo}</span>
          <StatusBadge status={order.status} />
        </div>
        <time className="text-xs text-muted-foreground" dateTime={order.createdAt}>
          {format.dateTime(new Date(order.createdAt), { dateStyle: 'medium', timeStyle: 'short' })}
        </time>
      </header>
      <ul className="space-y-1 text-sm">
        {order.items.map((item) => (
          <li key={item.productId} className="flex justify-between gap-4">
            <span>
              {item.name} <span className="text-muted-foreground">× {item.quantity}</span>
            </span>
            <span className="tabular-nums">
              {formatUsdc(BigInt(item.unitPrice) * BigInt(item.quantity))}
            </span>
          </li>
        ))}
      </ul>
      <dl className="grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
        <div>
          {showCustomer
            ? `${order.customerName} · ${order.customerEmail}`
            : `${t('soldBy')} ${order.businessName}`}
        </div>
        <div className="sm:text-right">{order.shippingAddress}</div>
        {order.txHash ? (
          <div className="flex items-center gap-1">
            {t('txHash')}: <CopyableText value={order.txHash} />
          </div>
        ) : null}
      </dl>
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="font-semibold tabular-nums">{formatUsdc(order.total)}</span>
        <div className="flex gap-2">{actions}</div>
      </footer>
    </article>
  )
}
