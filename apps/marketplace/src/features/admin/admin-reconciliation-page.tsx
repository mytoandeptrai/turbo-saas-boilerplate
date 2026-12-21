'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { useTranslations } from 'next-intl'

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
          <OutstandingSharesTable
            data={outstanding.data?.data ?? []}
            isLoading={outstanding.isLoading}
            emptyText={t('nothingOwed')}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('history')}</CardTitle>
          <CardDescription>{t('historyHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <PayoutsTable
            data={payouts.data?.data ?? []}
            isLoading={payouts.isLoading}
            emptyText={t('noPayouts')}
          />
        </CardContent>
      </Card>
    </div>
  )
}
