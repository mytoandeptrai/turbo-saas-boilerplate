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
import { SettingsForm } from '@/features/admin/components/settings-form'
import { $api } from '@/lib/api'

export function AdminSettingsPage() {
  const t = useTranslations('admin.settings')
  const query = $api.useQuery('get', '/api/marketplace/admin/settings')

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={query}>
          {query.data ? <SettingsForm settings={query.data} /> : null}
        </QueryState>
      </CardContent>
    </Card>
  )
}
