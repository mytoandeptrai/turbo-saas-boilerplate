'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { NativeSelect } from '@/components/native-select'
import { QueryState } from '@/components/query-state'
import { MerchantsTable } from '@/features/admin/components/merchants-table'
import { $api } from '@/lib/api'

const STATUSES = ['pending', 'active', 'suspended'] as const
type Status = (typeof STATUSES)[number]

export function AdminMerchantsPage() {
  const t = useTranslations('admin.merchants')
  const ts = useTranslations('status')
  const [status, setStatus] = useState<Status | ''>('')
  const query = $api.useQuery('get', '/api/marketplace/admin/businesses', {
    params: { query: { status: status || undefined } },
  })

  return (
    <div className="space-y-4">
      <NativeSelect
        aria-label={t('filter')}
        value={status}
        onChange={(event) => setStatus(STATUSES.find((item) => item === event.target.value) ?? '')}
      >
        <option value="">{t('all')}</option>
        {STATUSES.map((item) => (
          <option key={item} value={item}>
            {ts(item)}
          </option>
        ))}
      </NativeSelect>
      <QueryState query={query} isEmpty={query.data?.data.length === 0}>
        <MerchantsTable businesses={query.data?.data ?? []} />
      </QueryState>
    </div>
  )
}
