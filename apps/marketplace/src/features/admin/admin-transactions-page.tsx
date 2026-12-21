'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'

import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { useClampPage } from '@/hooks/use-clamp-page'
import { oneOf, useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'

const PAGE_SIZE = 25
const STATUSES = ['settled', 'not_charged', 'failed'] as const
const KINDS = ['api_call', 'credit_call', 'credit_topup', 'order'] as const
type StatusFilter = 'all' | (typeof STATUSES)[number]
type KindFilter = 'all' | (typeof KINDS)[number]

export function AdminTransactionsPage() {
  const t = useTranslations('admin.transactions')
  const tn = useTranslations('admin.nav')
  const ts = useTranslations('status')
  const tk = useTranslations('transactions.kindLabel')
  const tc = useTranslations('common')
  const { params, page, setPage, update } = useUrlFilters()
  const status: StatusFilter = oneOf(STATUSES, params.get('status')) ?? 'all'
  const kind: KindFilter = oneOf(KINDS, params.get('kind')) ?? 'all'

  const { data, isLoading } = $api.useQuery('get', '/api/marketplace/admin/transactions', {
    params: {
      query: {
        page,
        pageSize: PAGE_SIZE,
        ...(status === 'all' ? {} : { status }),
        ...(kind === 'all' ? {} : { kind }),
      },
    },
  })

  const transactions = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)
  const statusItems: { label: string; value: StatusFilter }[] = [
    { label: t('allStatuses'), value: 'all' },
    ...STATUSES.map((value) => ({ label: ts(value), value })),
  ]
  const kindItems: { label: string; value: KindFilter }[] = [
    { label: t('allKinds'), value: 'all' },
    ...KINDS.map((value) => ({ label: tk(value), value })),
  ]

  function handleStatusChange(value: StatusFilter | null) {
    update({ status: value && value !== 'all' ? value : undefined })
  }

  function handleKindChange(value: KindFilter | null) {
    update({ kind: value && value !== 'all' ? value : undefined })
  }

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('transactions')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Select
              items={statusItems}
              value={status}
              onValueChange={(value) => handleStatusChange(value as StatusFilter | null)}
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
            <Select
              items={kindItems}
              value={kind}
              onValueChange={(value) => handleKindChange(value as KindFilter | null)}
            >
              <SelectTrigger className="w-[160px]" aria-label={t('kind')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {kindItems.map((item) => (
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
        accounting
        showBusiness
        data={transactions}
        isLoading={isLoading}
        emptyText={tc('empty')}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
