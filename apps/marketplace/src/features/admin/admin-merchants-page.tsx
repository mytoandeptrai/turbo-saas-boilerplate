'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { MerchantsTable } from '@/features/admin/components/merchants-table'
import { $api } from '@/lib/api'

const STATUSES = ['pending', 'active', 'suspended'] as const
type StatusFilter = 'all' | (typeof STATUSES)[number]

export function AdminMerchantsPage() {
  const t = useTranslations('admin.merchants')
  const tn = useTranslations('admin.nav')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const [status, setStatus] = useState<StatusFilter>('all')

  const { data, isLoading } = $api.useQuery('get', '/api/marketplace/admin/businesses', {
    params: { query: status === 'all' ? {} : { status } },
  })

  const businesses = data?.data ?? []
  const statusItems: { label: string; value: StatusFilter }[] = [
    { label: t('all'), value: 'all' },
    ...STATUSES.map((value) => ({ label: ts(value), value })),
  ]

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('merchants')}
        description={
          businesses.length > 0 ? tc('totalRecords', { count: businesses.length }) : undefined
        }
        actions={
          <Select
            items={statusItems}
            value={status}
            onValueChange={(value) => setStatus((value as StatusFilter | null) ?? 'all')}
          >
            <SelectTrigger className="w-[180px]" aria-label={t('filter')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <MerchantsTable data={businesses} isLoading={isLoading} emptyText={tc('empty')} />
    </div>
  )
}
