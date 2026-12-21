'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { useSetDatasetRights } from '@/features/admin/hooks/use-set-dataset-rights'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Dataset = Schemas['DatasetDto']

export function DatasetsTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Dataset[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.datasets')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const setRights = useSetDatasetRights()

  const change = (dataset: Dataset, rightsStatus: 'approved' | 'rejected') => {
    const key = rightsStatus === 'approved' ? 'approveDataset' : 'rejectDataset'
    setConfirm({
      title: tf(`${key}.title`),
      description: tf(`${key}.description`, { name: dataset.name }),
      confirmLabel: rightsStatus === 'approved' ? t('approve') : t('reject'),
      destructive: rightsStatus === 'rejected',
      onConfirm: (close) =>
        setRights.mutate(
          { params: { path: { id: dataset.id } }, body: { rightsStatus } },
          { onSuccess: close },
        ),
    })
  }

  const columns: ColumnDef<Dataset>[] = [
    {
      accessorKey: 'name',
      header: t('dataset'),
      cell: ({ row: { original: dataset } }) => (
        <>
          <div className="font-medium">{dataset.name}</div>
          <div className="font-mono text-xs text-muted-foreground">{dataset.storageRef}</div>
        </>
      ),
    },
    { accessorKey: 'providerName', header: t('provider') },
    {
      accessorKey: 'acquisitionCost',
      header: () => <div className="text-right">{t('cost')}</div>,
      cell: ({ row }) => (
        <div className="text-right whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.acquisitionCost)}
        </div>
      ),
    },
    {
      accessorKey: 'rights',
      header: t('rights'),
      cell: ({ row }) => (
        <div className="max-w-56 text-xs whitespace-normal text-muted-foreground">
          {row.original.rights || '—'}
        </div>
      ),
    },
    {
      accessorKey: 'rightsStatus',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.original.rightsStatus} />,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">{t('actions')}</div>,
      cell: ({ row: { original: dataset } }) => (
        <div className="flex justify-end gap-1">
          {dataset.rightsStatus === 'approved' ? null : (
            <Button
              size="sm"
              disabled={setRights.isPending}
              onClick={() => change(dataset, 'approved')}
            >
              {t('approve')}
            </Button>
          )}
          {dataset.rightsStatus === 'rejected' ? null : (
            <Button
              size="sm"
              variant="destructive"
              disabled={setRights.isPending}
              onClick={() => change(dataset, 'rejected')}
            >
              {t('reject')}
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
      <ConfirmDialog
        action={confirm}
        pending={setRights.isPending}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
