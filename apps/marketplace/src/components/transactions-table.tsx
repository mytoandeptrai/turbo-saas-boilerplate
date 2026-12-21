'use client'

import { Badge } from '@workspace/ui/components/badge'
import { cn } from '@workspace/ui/lib/utils'
import { useFormatter, useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'
import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { TxHashLink } from '@/components/tx-hash-link'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'

type Transaction = Schemas['TransactionDto']

const RECONCILE_STYLE: Record<NonNullable<Transaction['reconcileStatus']>, string> = {
  pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  matched: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  missing_onchain: 'bg-destructive/15 text-destructive',
}

const amountCell = (value: ReactNode) => (
  <div className="text-right whitespace-nowrap tabular-nums">{value}</div>
)

/** `accounting` adds the marketplace revenue, cost and fee columns (admin view) */
export function TransactionsTable({
  data,
  isLoading,
  emptyText,
  accounting = false,
  showBusiness = false,
  showKind = true,
  reconciliation = false,
}: Readonly<{
  data: Transaction[]
  isLoading?: boolean
  emptyText?: string
  accounting?: boolean
  showBusiness?: boolean
  /** Off where every row is a data call, so the column says nothing */
  showKind?: boolean
  /** Adds the receiving wallet and how the sale compares with the chain */
  reconciliation?: boolean
}>) {
  const t = useTranslations('transactions')
  const format = useFormatter()

  const businessColumns: ColumnDef<Transaction>[] = showBusiness
    ? [
        {
          accessorKey: 'businessName',
          header: t('merchant'),
          cell: ({ row }) => <div className="max-w-40 truncate">{row.original.businessName}</div>,
        },
      ]
    : []

  const accountingColumns: ColumnDef<Transaction>[] = accounting
    ? [
        {
          accessorKey: 'revenue',
          header: () => <AlignRight>{t('revenue')}</AlignRight>,
          cell: ({ row }) => amountCell(formatUsdc(row.original.revenue)),
        },
        {
          id: 'costs',
          header: () => <AlignRight>{t('costs')}</AlignRight>,
          cell: ({ row }) =>
            amountCell(
              formatUsdc(row.original.costs.reduce((sum, cost) => sum + BigInt(cost.amount), 0n)),
            ),
        },
        {
          accessorKey: 'signetFee',
          header: () => <AlignRight>{t('signetFee')}</AlignRight>,
          cell: ({ row }) => amountCell(formatUsdc(row.original.signetFee)),
        },
      ]
    : []

  const walletColumns: ColumnDef<Transaction>[] = reconciliation
    ? [
        {
          accessorKey: 'payTo',
          header: t('payTo'),
          cell: ({ row }) => <CopyableText value={row.original.payTo} />,
        },
      ]
    : []

  const reconcileColumns: ColumnDef<Transaction>[] = reconciliation
    ? [
        {
          accessorKey: 'reconcileStatus',
          header: t('reconcile'),
          cell: ({ row: { original: transaction } }) =>
            transaction.reconcileStatus ? (
              <Badge
                variant="secondary"
                title={t(`reconcileHint.${transaction.reconcileStatus}`)}
                className={cn('border-transparent', RECONCILE_STYLE[transaction.reconcileStatus])}
              >
                {t(`reconcileLabel.${transaction.reconcileStatus}`)}
              </Badge>
            ) : (
              <span className="text-muted-foreground">—</span>
            ),
        },
      ]
    : []

  const columns: ColumnDef<Transaction>[] = [
    {
      accessorKey: 'createdAt',
      header: t('time'),
      cell: ({ row }) => (
        <div className="text-xs whitespace-nowrap text-muted-foreground">
          {format.dateTime(new Date(row.original.createdAt), {
            dateStyle: 'short',
            timeStyle: 'short',
          })}
        </div>
      ),
    },
    ...(showKind
      ? [
          {
            accessorKey: 'kind',
            header: t('kind'),
            cell: ({ row: { original: transaction } }) => (
              <div className="flex items-center gap-1">
                <Badge variant="outline">{t(`kindLabel.${transaction.kind}`)}</Badge>
                {transaction.source ? (
                  <Badge variant="secondary">{transaction.source}</Badge>
                ) : null}
                {transaction.cacheHit ? <Badge variant="secondary">{t('cache')}</Badge> : null}
              </div>
            ),
          } satisfies ColumnDef<Transaction>,
        ]
      : []),
    {
      accessorKey: 'productName',
      header: t('product'),
      cell: ({ row }) => <div className="max-w-48 truncate">{row.original.productName ?? '—'}</div>,
    },
    ...businessColumns,
    {
      accessorKey: 'payer',
      header: t('payer'),
      cell: ({ row }) => <CopyableText value={row.original.payer} />,
    },
    ...walletColumns,
    {
      accessorKey: 'amount',
      header: () => <AlignRight>{t('amount')}</AlignRight>,
      cell: ({ row: { original: transaction } }) =>
        amountCell(
          transaction.creditsUsed > 0
            ? t('credits', { count: transaction.creditsUsed })
            : formatUsdc(transaction.amount),
        ),
    },
    ...accountingColumns,
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => (
        <span title={row.original.failureReason ?? undefined}>
          <StatusBadge status={row.original.status} />
        </span>
      ),
    },
    ...reconcileColumns,
    {
      accessorKey: 'txHash',
      header: t('txHash'),
      cell: ({ row }) => <TxHashLink value={row.original.txHash} />,
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}
