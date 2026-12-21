'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useFormatter, useTranslations } from 'next-intl'

import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { SourceBadge } from '@/components/status-badge'
import { formatBps, formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'

type SourceRow = Schemas['SourceReportDto']
type BusinessRow = Schemas['BusinessReportDto']

const numeric = (value: ReactNode) => <div className="text-right tabular-nums">{value}</div>

export function SourceReportTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: SourceRow[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.report')
  const format = useFormatter()

  const columns: ColumnDef<SourceRow>[] = [
    {
      accessorKey: 'source',
      header: t('model'),
      cell: ({ row }) => <SourceBadge source={row.original.source} />,
    },
    {
      accessorKey: 'calls',
      header: () => <AlignRight>{t('calls')}</AlignRight>,
      cell: ({ row }) => numeric(format.number(row.original.calls)),
    },
    {
      accessorKey: 'gmv',
      header: () => <AlignRight>{t('gmv')}</AlignRight>,
      cell: ({ row }) => numeric(formatUsdc(row.original.gmv)),
    },
    {
      accessorKey: 'revenue',
      header: () => <AlignRight>{t('revenue')}</AlignRight>,
      cell: ({ row }) => numeric(formatUsdc(row.original.revenue)),
    },
    {
      id: 'costs',
      header: () => <AlignRight>{t('costs')}</AlignRight>,
      cell: ({ row }) =>
        numeric(formatUsdc(BigInt(row.original.cogs) + BigInt(row.original.providerShare))),
    },
    {
      accessorKey: 'marginBps',
      header: () => <AlignRight>{t('marginShort')}</AlignRight>,
      cell: ({ row }) => numeric(formatBps(row.original.marginBps)),
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}

export function BusinessReportTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: BusinessRow[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.report')
  const format = useFormatter()

  const columns: ColumnDef<BusinessRow>[] = [
    {
      accessorKey: 'name',
      header: t('merchant'),
      cell: ({ row }) => (
        <>
          <span className="mr-2">{row.original.name}</span>
          {row.original.isCompany ? <Badge>{t('operator')}</Badge> : null}
        </>
      ),
    },
    {
      accessorKey: 'transactions',
      header: () => <AlignRight>{t('transactions')}</AlignRight>,
      cell: ({ row }) => numeric(format.number(row.original.transactions)),
    },
    {
      accessorKey: 'gmv',
      header: () => <AlignRight>{t('gmv')}</AlignRight>,
      cell: ({ row }) => numeric(formatUsdc(row.original.gmv)),
    },
    {
      accessorKey: 'revenue',
      header: () => <AlignRight>{t('revenue')}</AlignRight>,
      cell: ({ row }) => numeric(formatUsdc(row.original.revenue)),
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}
