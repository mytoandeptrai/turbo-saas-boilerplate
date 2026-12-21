'use client'

import { Button } from '@workspace/ui/components/button'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { usePayProvider } from '@/features/admin/hooks/use-pay-provider'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Share = Schemas['OutstandingShareDto']
type Payout = Schemas['PayoutDto']

function usePeriodFormatter() {
  const format = useFormatter()
  return (start: string, end: string) =>
    format.dateTimeRange(new Date(start), new Date(end), { dateStyle: 'medium' })
}

/** Revenue share owed to each source C provider, with a pay action */
export function OutstandingSharesTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Share[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.reconciliation')
  const format = useFormatter()
  const period = usePeriodFormatter()
  const pay = usePayProvider()
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)

  const columns: ColumnDef<Share>[] = [
    {
      accessorKey: 'providerName',
      header: t('provider'),
      cell: ({ row }) => <span className="font-medium">{row.original.providerName}</span>,
    },
    {
      id: 'period',
      header: t('period'),
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {period(row.original.periodStart, row.original.periodEnd)}
        </span>
      ),
    },
    {
      accessorKey: 'entryCount',
      header: () => <AlignRight>{t('calls')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{format.number(row.original.entryCount)}</div>
      ),
    },
    {
      accessorKey: 'amount',
      header: () => <AlignRight>{t('amount')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right font-medium tabular-nums">{formatUsdc(row.original.amount)}</div>
      ),
    },
    {
      accessorKey: 'payoutAddress',
      header: t('payoutAddress'),
      cell: ({ row }) => <CopyableText value={row.original.payoutAddress} />,
    },
    {
      id: 'actions',
      header: () => <AlignRight>{t('actions')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right">
          <Button
            size="sm"
            disabled={pay.isPending}
            onClick={() =>
              setConfirm({
                title: tf('payProvider.title'),
                description: tf('payProvider.description', {
                  name: row.original.providerName,
                  amount: formatUsdc(row.original.amount),
                }),
                confirmLabel: t('pay'),
                onConfirm: (close) =>
                  pay.mutate(
                    {
                      params: { path: { id: row.original.providerId } },
                      body: { expectedAmount: row.original.amount },
                    },
                    { onSuccess: close, onError: close },
                  ),
              })
            }
          >
            {t('pay')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
      <ConfirmDialog action={confirm} pending={pay.isPending} onClose={() => setConfirm(null)} />
    </>
  )
}

export function PayoutsTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Payout[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.reconciliation')
  const format = useFormatter()
  const period = usePeriodFormatter()

  const columns: ColumnDef<Payout>[] = [
    {
      accessorKey: 'createdAt',
      header: t('paidAt'),
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {format.dateTime(new Date(row.original.createdAt), {
            dateStyle: 'medium',
            timeStyle: 'short',
          })}
        </span>
      ),
    },
    {
      accessorKey: 'providerName',
      header: t('provider'),
      cell: ({ row }) => <span className="font-medium">{row.original.providerName}</span>,
    },
    {
      id: 'period',
      header: t('period'),
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {period(row.original.periodStart, row.original.periodEnd)}
        </span>
      ),
    },
    {
      accessorKey: 'entryCount',
      header: () => <AlignRight>{t('calls')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{format.number(row.original.entryCount)}</div>
      ),
    },
    {
      accessorKey: 'amount',
      header: () => <AlignRight>{t('amount')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{formatUsdc(row.original.amount)}</div>
      ),
    },
    {
      accessorKey: 'txHash',
      header: t('txHash'),
      cell: ({ row }) => <CopyableText value={row.original.txHash} />,
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}
