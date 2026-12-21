'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { useSetBusinessStatus } from '@/features/admin/hooks/use-set-business-status'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Business = Schemas['BusinessDto']

export function MerchantsTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Business[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.merchants')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const format = useFormatter()
  const setBusinessStatus = useSetBusinessStatus()

  const change = (business: Business, status: 'active' | 'suspended') => {
    const key =
      status === 'suspended'
        ? 'suspendMerchant'
        : business.status === 'pending'
          ? 'approveMerchant'
          : 'reinstateMerchant'
    const label =
      status === 'suspended'
        ? t('suspend')
        : business.status === 'pending'
          ? t('approve')
          : t('reinstate')
    setConfirm({
      title: tf(`${key}.title`),
      description: tf(`${key}.description`, { name: business.name }),
      confirmLabel: label,
      destructive: status === 'suspended',
      onConfirm: (close) =>
        setBusinessStatus.mutate(
          { params: { path: { id: business.id } }, body: { status } },
          { onSuccess: close },
        ),
    })
  }

  const columns: ColumnDef<Business>[] = [
    {
      accessorKey: 'name',
      header: t('merchant'),
      cell: ({ row: { original: business } }) => (
        <>
          <div className="flex items-center gap-2 font-medium">
            {business.name}
            {business.isCompany ? <Badge>{t('operator')}</Badge> : null}
          </div>
          <div className="text-xs text-muted-foreground">{business.category}</div>
        </>
      ),
    },
    {
      accessorKey: 'signetBusinessId',
      header: t('businessId'),
      cell: ({ row }) => <CopyableText value={row.original.signetBusinessId} />,
    },
    {
      accessorKey: 'productCount',
      header: () => <div className="text-right">{t('products')}</div>,
      cell: ({ row }) => <div className="text-right tabular-nums">{row.original.productCount}</div>,
    },
    {
      accessorKey: 'createdAt',
      header: t('registered'),
      cell: ({ row }) => (
        <div className="text-xs text-muted-foreground">
          {format.dateTime(new Date(row.original.createdAt), { dateStyle: 'medium' })}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">{t('actions')}</div>,
      cell: ({ row: { original: business } }) => (
        <div className="flex justify-end gap-1">
          {business.status === 'active' ? null : (
            <Button
              size="sm"
              disabled={setBusinessStatus.isPending}
              onClick={() => change(business, 'active')}
            >
              {business.status === 'pending' ? t('approve') : t('reinstate')}
            </Button>
          )}
          {business.status === 'active' && !business.isCompany ? (
            <Button
              size="sm"
              variant="destructive"
              disabled={setBusinessStatus.isPending}
              onClick={() => change(business, 'suspended')}
            >
              {t('suspend')}
            </Button>
          ) : null}
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
      <ConfirmDialog
        action={confirm}
        pending={setBusinessStatus.isPending}
        onClose={() => setConfirm(null)}
      />
    </>
  )
}
