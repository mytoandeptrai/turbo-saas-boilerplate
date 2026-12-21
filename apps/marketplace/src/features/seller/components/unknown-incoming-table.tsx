'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'

import { CopyableText } from '@/components/copyable-text'
import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { TablePagination } from '@/components/table-pagination'
import { TxHashLink } from '@/components/tx-hash-link'
import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

const PAGE_SIZE = 10

type Incoming = Schemas['UnknownIncomingDto']

/** Transfers that reached a smart account without a marketplace sale behind them */
export function UnknownIncomingTable({
  businessId,
  payTo,
}: Readonly<{ businessId: string; payTo?: string }>) {
  const t = useTranslations('seller.revenue.incoming')
  const format = useFormatter()
  const [page, setPage] = useState(1)
  // A different wallet filter is a different list: start again from its first page
  const [filter, setFilter] = useState(payTo)
  if (filter !== payTo) {
    setFilter(payTo)
    setPage(1)
  }

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/incoming',
    {
      params: {
        path: { businessId },
        query: { page, pageSize: PAGE_SIZE, ...(payTo ? { payTo } : {}) },
      },
    },
  )
  const total = data?.total ?? 0

  const columns: ColumnDef<Incoming>[] = [
    {
      accessorKey: 'blockTimestamp',
      header: t('time'),
      cell: ({ row }) => (
        <div className="text-xs whitespace-nowrap text-muted-foreground">
          {format.dateTime(new Date(row.original.blockTimestamp), {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </div>
      ),
    },
    {
      accessorKey: 'saAddress',
      header: t('sa'),
      cell: ({ row }) => <CopyableText value={row.original.saAddress} />,
    },
    {
      accessorKey: 'from',
      header: t('from'),
      cell: ({ row }) => <CopyableText value={row.original.from} />,
    },
    {
      accessorKey: 'amount',
      header: () => <AlignRight>{t('amount')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.amount)}
        </div>
      ),
    },
    {
      accessorKey: 'txHash',
      header: t('txHash'),
      cell: ({ row }) => <TxHashLink value={row.original.txHash} />,
    },
  ]

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{t('title')}</h2>
        <p className="text-sm text-muted-foreground">
          {data && total > 0
            ? t('summary', { count: total, amount: formatUsdc(data.amount) })
            : t('description')}
        </p>
      </div>
      <DataTable
        columns={columns}
        data={data?.data ?? []}
        isLoading={isLoading}
        emptyText={t('empty')}
      />
      <TablePagination
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
        onPageChange={setPage}
      />
    </section>
  )
}
