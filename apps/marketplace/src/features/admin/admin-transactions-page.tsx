'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { NativeSelect } from '@/components/native-select'
import { QueryState } from '@/components/query-state'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { $api } from '@/lib/api'

const STATUSES = ['settled', 'not_charged', 'failed'] as const
const KINDS = ['api_call', 'credit_call', 'credit_topup', 'order'] as const

export function AdminTransactionsPage() {
  const t = useTranslations('admin.transactions')
  const ts = useTranslations('status')
  const tk = useTranslations('transactions.kindLabel')
  const [status, setStatus] = useState<(typeof STATUSES)[number] | undefined>()
  const [kind, setKind] = useState<(typeof KINDS)[number] | undefined>()
  const [page, setPage] = useState(1)
  const query = $api.useQuery('get', '/api/marketplace/admin/transactions', {
    params: { query: { page, pageSize: 25, status, kind } },
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <NativeSelect
          aria-label={t('status')}
          value={status ?? ''}
          onChange={(event) => {
            setStatus(STATUSES.find((item) => item === event.target.value))
            setPage(1)
          }}
        >
          <option value="">{t('allStatuses')}</option>
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {ts(item)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('kind')}
          value={kind ?? ''}
          onChange={(event) => {
            setKind(KINDS.find((item) => item === event.target.value))
            setPage(1)
          }}
        >
          <option value="">{t('allKinds')}</option>
          {KINDS.map((item) => (
            <option key={item} value={item}>
              {tk(item)}
            </option>
          ))}
        </NativeSelect>
      </div>
      <QueryState query={query} isEmpty={query.data?.data.length === 0}>
        {query.data ? (
          <div className="space-y-3">
            <TransactionsTable transactions={query.data.data} accounting showBusiness />
            <TablePagination
              page={query.data.page}
              totalPages={getTotalPages(query.data)}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </QueryState>
    </div>
  )
}
