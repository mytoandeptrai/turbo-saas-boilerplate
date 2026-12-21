'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { useTranslations } from 'next-intl'

import { CreateDatasetForm } from '@/features/admin/components/create-dataset-form'
import { CreateProviderForm } from '@/features/admin/components/create-provider-form'
import { DatasetsTable } from '@/features/admin/components/datasets-table'
import { ProvidersTable } from '@/features/admin/components/providers-table'
import { $api } from '@/lib/api'

export function AdminProvidersPage() {
  const tp = useTranslations('admin.providers')
  const td = useTranslations('admin.datasets')
  const tc = useTranslations('common')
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
          <ProvidersTable
            data={providers.data?.data ?? []}
            isLoading={providers.isLoading}
            emptyText={tc('empty')}
          />
          <CreateProviderForm />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{td('title')}</CardTitle>
          <CardDescription>{td('description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <DatasetsTable
            data={datasets.data?.data ?? []}
            isLoading={datasets.isLoading}
            emptyText={tc('empty')}
          />
          <CreateDatasetForm providers={providers.data?.data ?? []} />
        </CardContent>
      </Card>
    </div>
  )
}
