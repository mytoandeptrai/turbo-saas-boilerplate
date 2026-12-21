'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { TransactionTable } from '@/components/transaction-table'
import { Pager, QueryState } from '@/components/ui-kit'
import { useSeller } from '@/features/seller/context'
import { api } from '@/lib/api'

export default function SellerTransactionsPage() {
  const t = useTranslations('seller')
  const { business } = useSeller()
  const [page, setPage] = useState(1)
  const query = api.useQuery(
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
          <TransactionTable transactions={query.data.data} />
          <Pager
            page={query.data.page}
            hasMore={query.data.hasMore}
            total={query.data.total}
            onPage={setPage}
          />
        </div>
      ) : null}
    </QueryState>
  )
}
