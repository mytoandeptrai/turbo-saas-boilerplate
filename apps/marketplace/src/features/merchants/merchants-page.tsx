'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useDeferredValue, useState } from 'react'

import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { $api } from '@/lib/api'

export function MerchantsPage() {
  const t = useTranslations('merchants')
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const query = $api.useQuery('get', '/api/marketplace/businesses', {
    params: { query: q ? { q } : {} },
  })

  return (
    <>
      <TablePageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Input
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-[220px]"
          />
        }
      />
      <QueryState
        query={query}
        isEmpty={query.data?.data.length === 0}
        emptyLabel={q ? t('noResults') : undefined}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.data?.data.map((business) => (
            <Link
              key={business.id}
              href={appPaths.merchants.detail.getHref(business.slug)}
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
