'use client'

import { useTranslations } from 'next-intl'

import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useClampPage } from '@/hooks/use-clamp-page'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'

const PAGE_SIZE = 20

export function SellerTransactionsPage() {
  const t = useTranslations('seller')
  const tc = useTranslations('common')
  const { business } = useSeller()
  const { page, setPage } = useUrlFilters()

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/transactions',
    { params: { path: { businessId: business.id }, query: { page, pageSize: PAGE_SIZE } } },
  )

  const transactions = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={t('nav.transactions')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
      />

      <TransactionsTable
        data={transactions}
        isLoading={isLoading}
        emptyText={t('noTransactions')}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}
