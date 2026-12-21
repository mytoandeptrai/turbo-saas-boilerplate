'use client'

import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'
import { useDeferredValue, useState } from 'react'

import { StatCard } from '@/components/stat-card'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { ConnectPrompt } from '@/features/seller/components/connect-prompt'
import { useSignet } from '@/features/seller/components/signet-provider'
import { useClampPage } from '@/hooks/use-clamp-page'
import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

const PAGE_SIZE = 20
const STATUSES = ['settled', 'not_charged', 'failed'] as const
type StatusFilter = 'all' | (typeof STATUSES)[number]

/** Payments received by the connected business, with its total revenue */
export function SellerRevenuePage() {
  const t = useTranslations('seller.revenue')
  const tn = useTranslations('seller.nav')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const { business } = useSignet()
  const businessId = business?.id ?? ''
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)

  const revenue = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/revenue',
    { params: { path: { businessId } } },
    { enabled: business !== null },
  )
  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/transactions',
    {
      params: {
        path: { businessId },
        query: {
          page,
          pageSize: PAGE_SIZE,
          ...(q ? { q } : {}),
          ...(status === 'all' ? {} : { status }),
        },
      },
    },
    { enabled: business !== null },
  )

  const transactions = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)
  const statusItems: { label: string; value: StatusFilter }[] = [
    { label: t('allStatuses'), value: 'all' },
    ...STATUSES.map((value) => ({ label: ts(value), value })),
  ]

  if (!business) return <ConnectPrompt />

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t('business')}
          value={<span className="text-xl">{business.name}</span>}
          hint={business.signetBusinessId}
        />
        <StatCard
          label={t('total')}
          value={revenue.data ? formatUsdc(revenue.data.revenue) : '—'}
          hint={t('totalHint')}
        />
        <StatCard
          label={t('settled')}
          value={revenue.data ? revenue.data.settled.toLocaleString() : '—'}
          hint={t('settledHint')}
        />
      </div>

      <TablePageHeader
        title={tn('transactions')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Input
              type="search"
              aria-label={t('search')}
              placeholder={t('search')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-[260px]"
            />
            <Select
              items={statusItems}
              value={status}
              onValueChange={(value) => {
                setStatus((value as StatusFilter | null) ?? 'all')
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[160px]" aria-label={t('status')}>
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
          </div>
        }
      />

      <TransactionsTable
        data={transactions}
        isLoading={isLoading}
        emptyText={q || status !== 'all' ? tc('empty') : t('empty')}
        showKind={false}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
