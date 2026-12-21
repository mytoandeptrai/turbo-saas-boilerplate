'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { QueryState } from '@/components/query-state'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { useSeller } from '@/features/seller/components/seller-provider'
import { $api } from '@/lib/api'

export function SellerTransactionsPage() {
  const t = useTranslations('seller')
  const { business } = useSeller()
  const [page, setPage] = useState(1)
  const query = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/transactions',
    { params: { path: { businessId: business.id }, query: { page, pageSize: 20 } } },
  )

  return (
    <QueryState
      query={query}
      isEmpty={query.data?.data.length === 0}
      emptyLabel={t('noTransactions')}
    >
      {query.data ? (
        <div className="space-y-3">
          <TransactionsTable transactions={query.data.data} />
          <TablePagination
            page={query.data.page}
            totalPages={getTotalPages(query.data)}
            onPageChange={setPage}
          />
        </div>
      ) : null}
    </QueryState>
  )
}
