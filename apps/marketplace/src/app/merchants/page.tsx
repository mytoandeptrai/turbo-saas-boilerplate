'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { PageHeader, QueryState } from '@/components/ui-kit'
import { api } from '@/lib/api'

export default function MerchantsPage() {
  const t = useTranslations('merchants')
  const query = api.useQuery('get', '/api/marketplace/businesses')

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <QueryState query={query} isEmpty={query.data?.data.length === 0}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data?.data.map((business) => (
            <Link
              key={business.id}
              href={`/merchants/${business.slug}`}
              className="space-y-2 rounded-lg border bg-card p-4 transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-medium">{business.name}</h2>
                {business.isCompany ? <Badge>{t('operator')}</Badge> : null}
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">{business.description}</p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{business.category}</span>
                <span>{t('productCount', { count: business.productCount })}</span>
              </div>
            </Link>
          ))}
        </div>
      </QueryState>
    </>
  )
}
