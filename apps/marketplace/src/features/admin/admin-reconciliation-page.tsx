'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { useTranslations } from 'next-intl'

import { QueryState } from '@/components/query-state'
import {
  OutstandingSharesTable,
  PayoutsTable,
} from '@/features/admin/components/reconciliation-tables'
import { $api } from '@/lib/api'

export function AdminReconciliationPage() {
  const t = useTranslations('admin.reconciliation')
  const outstanding = $api.useQuery('get', '/api/marketplace/admin/reconciliation')
  const payouts = $api.useQuery('get', '/api/marketplace/admin/payouts')

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('outstanding')}</CardTitle>
          <CardDescription>{t('outstandingHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState
            query={outstanding}
            isEmpty={outstanding.data?.data.length === 0}
            emptyLabel={t('nothingOwed')}
          >
            <OutstandingSharesTable shares={outstanding.data?.data ?? []} />
          </QueryState>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('history')}</CardTitle>
          <CardDescription>{t('historyHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState
            query={payouts}
            isEmpty={payouts.data?.data.length === 0}
            emptyLabel={t('noPayouts')}
          >
            <PayoutsTable payouts={payouts.data?.data ?? []} />
          </QueryState>
        </CardContent>
      </Card>
    </div>
  )
}
