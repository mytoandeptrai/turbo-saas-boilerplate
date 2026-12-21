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
import { CreateDatasetForm } from '@/features/admin/components/create-dataset-form'
import { CreateProviderForm } from '@/features/admin/components/create-provider-form'
import { DatasetsTable } from '@/features/admin/components/datasets-table'
import { ProvidersTable } from '@/features/admin/components/providers-table'
import { $api } from '@/lib/api'

export function AdminProvidersPage() {
  const tp = useTranslations('admin.providers')
  const td = useTranslations('admin.datasets')
  const providers = $api.useQuery('get', '/api/marketplace/admin/providers')
  const datasets = $api.useQuery('get', '/api/marketplace/admin/datasets')

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{tp('title')}</CardTitle>
          <CardDescription>{tp('description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <QueryState query={providers} isEmpty={providers.data?.data.length === 0}>
            <ProvidersTable providers={providers.data?.data ?? []} />
          </QueryState>
          <CreateProviderForm />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{td('title')}</CardTitle>
          <CardDescription>{td('description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <QueryState query={datasets} isEmpty={datasets.data?.data.length === 0}>
            <DatasetsTable datasets={datasets.data?.data ?? []} />
          </QueryState>
          <CreateDatasetForm providers={providers.data?.data ?? []} />
        </CardContent>
      </Card>
    </div>
  )
}
