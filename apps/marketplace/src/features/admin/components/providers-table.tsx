'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import * as z from 'zod'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { useUpdateProvider } from '@/features/admin/hooks/use-update-provider'
import { formatBps } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Provider = Schemas['ProviderDto']

export const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/

const payoutAddressSchema = z.object({ payoutAddress: z.string().regex(ADDRESS_PATTERN) })

type PayoutAddressValues = z.infer<typeof payoutAddressSchema>

/** Shows the payout address; a provider registered without one can have it set here */
function PayoutAddress({
  value,
  disabled,
  onSave,
}: Readonly<{ value: string; disabled: boolean; onSave: (address: string) => void }>) {
  const t = useTranslations('admin.providers')
  const { register, handleSubmit, formState } = useForm<PayoutAddressValues>({
    resolver: zodResolver(payoutAddressSchema),
    defaultValues: { payoutAddress: '' },
  })

  if (value) return <CopyableText value={value} />
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={handleSubmit((values) => onSave(values.payoutAddress))}
      noValidate
    >
      <Input
        {...register('payoutAddress')}
        placeholder="0x…"
        aria-label={t('payoutAddress')}
        aria-invalid={Boolean(formState.errors.payoutAddress)}
        className="h-8 w-44 font-mono text-xs"
      />
      <Button type="submit" size="sm" variant="outline" disabled={disabled}>
        {t('setAddress')}
      </Button>
    </form>
  )
}

export function ProvidersTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Provider[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('admin.providers')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const update = useUpdateProvider()

  const columns: ColumnDef<Provider>[] = [
    {
      accessorKey: 'name',
      header: t('name'),
      cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
    },
    {
      accessorKey: 'contractRef',
      header: t('contract'),
      cell: ({ row }) => (
        <span className="font-mono text-xs">{row.original.contractRef || '—'}</span>
      ),
    },
    {
      accessorKey: 'shareBps',
      header: () => <div className="text-right">{t('share')}</div>,
      cell: ({ row }) => (
        <div className="text-right tabular-nums">{formatBps(row.original.shareBps)}</div>
      ),
    },
    {
      accessorKey: 'payoutAddress',
      header: t('payoutAddress'),
      cell: ({ row: { original: provider } }) => (
        <PayoutAddress
          value={provider.payoutAddress}
          disabled={update.isPending}
          onSave={(payoutAddress) =>
            setConfirm({
              title: tf('setPayoutAddress.title'),
              description: tf('setPayoutAddress.description', {
                name: provider.name,
                address: payoutAddress,
              }),
              confirmLabel: tf('setPayoutAddress.confirm'),
              onConfirm: (close) =>
                update.mutate(
                  { params: { path: { id: provider.id } }, body: { payoutAddress } },
                  { onSuccess: close },
                ),
            })
          }
        />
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
      cell: ({ row: { original: provider } }) => (
        <div className="text-right">
          <Button
            size="sm"
            variant={provider.status === 'active' ? 'destructive' : 'outline'}
            disabled={update.isPending}
            onClick={() => {
              const suspend = provider.status === 'active'
              const key = suspend ? 'suspendProvider' : 'reinstateProvider'
              setConfirm({
                title: tf(`${key}.title`),
                description: tf(`${key}.description`, { name: provider.name }),
                confirmLabel: suspend ? t('suspend') : t('reinstate'),
                destructive: suspend,
                onConfirm: (close) =>
                  update.mutate(
                    {
                      params: { path: { id: provider.id } },
                      body: { status: suspend ? 'suspended' : 'active' },
                    },
                    { onSuccess: close },
                  ),
              })
            }}
          >
            {provider.status === 'active' ? t('suspend') : t('reinstate')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
      <ConfirmDialog action={confirm} pending={update.isPending} onClose={() => setConfirm(null)} />
    </>
  )
}
