'use client'

import { useFormatter, useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'
import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'

type Order = Schemas['OrderDto']

/** `showCustomer` swaps the merchant column for the buyer (seller view) */
export function OrdersTable({
  data,
  isLoading,
  emptyText,
  showCustomer = false,
  actions,
}: Readonly<{
  data: Order[]
  isLoading?: boolean
  emptyText?: string
  showCustomer?: boolean
  actions?: (order: Order) => ReactNode
}>) {
  const t = useTranslations('orders')
  const format = useFormatter()

  const partyColumn: ColumnDef<Order> = showCustomer
    ? {
        id: 'customer',
        header: t('customer'),
        cell: ({ row }) => (
          <div className="max-w-48">
            <div className="truncate">{row.original.customerName}</div>
            <div className="truncate text-xs text-muted-foreground">
              {row.original.customerEmail}
            </div>
          </div>
        ),
      }
    : {
        accessorKey: 'businessName',
        header: t('merchant'),
        cell: ({ row }) => <div className="max-w-40 truncate">{row.original.businessName}</div>,
      }

  const actionColumns: ColumnDef<Order>[] = actions
    ? [
        {
          id: 'actions',
          header: () => <AlignRight>{t('actions')}</AlignRight>,
          cell: ({ row }) => <div className="flex justify-end gap-2">{actions(row.original)}</div>,
        },
      ]
    : []

  const columns: ColumnDef<Order>[] = [
    {
      accessorKey: 'orderNo',
      header: t('orderNo'),
      cell: ({ row }) => (
        <div className="whitespace-nowrap">
          <div className="font-mono text-sm">{row.original.orderNo}</div>
          <time className="text-xs text-muted-foreground" dateTime={row.original.createdAt}>
            {format.dateTime(new Date(row.original.createdAt), {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </time>
        </div>
      ),
    },
    {
      id: 'items',
      header: t('items'),
      cell: ({ row }) => (
        <ul className="space-y-0.5">
          {row.original.items.map((item) => (
            <li key={item.productId}>
              {item.name} <span className="text-muted-foreground">× {item.quantity}</span>
            </li>
          ))}
        </ul>
      ),
    },
    partyColumn,
    {
      accessorKey: 'shippingAddress',
      header: t('shippingAddress'),
      cell: ({ row }) => (
        <div className="max-w-44 truncate" title={row.original.shippingAddress}>
          {row.original.shippingAddress}
        </div>
      ),
    },
    {
      accessorKey: 'total',
      header: () => <AlignRight>{t('total')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right font-semibold whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.total)}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'txHash',
      header: t('txHash'),
      cell: ({ row }) => (row.original.txHash ? <CopyableText value={row.original.txHash} /> : '—'),
    },
    ...actionColumns,
  ]

  return (
    <DataTable
      columns={columns}
      data={data}
      isLoading={isLoading}
      emptyText={emptyText}
      getRowId={(order) => order.id}
    />
  )
}
