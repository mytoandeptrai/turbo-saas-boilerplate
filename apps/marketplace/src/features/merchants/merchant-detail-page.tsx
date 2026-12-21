'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'

import { CopyableText } from '@/components/copyable-text'
import { ProductGrid } from '@/components/product-card'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { useClampPage } from '@/hooks/use-clamp-page'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'

export function MerchantDetailPage() {
  const t = useTranslations('merchants')
  const { slug } = useParams<{ slug: string }>()
  const { page, setPage } = useUrlFilters()
  const business = $api.useQuery('get', '/api/marketplace/businesses/{slug}', {
    params: { path: { slug } },
  })
  const products = $api.useQuery('get', '/api/marketplace/products', {
    params: { query: { business: slug, page, pageSize: 12 } },
  })
  useClampPage(page, getTotalPages(products.data), setPage, products.data !== undefined)

  return (
    <QueryState query={business}>
      {business.data ? (
        <>
          <TablePageHeader
            title={business.data.name}
            description={business.data.description}
            actions={business.data.isCompany ? <Badge>{t('operator')}</Badge> : null}
          />
          <dl className="grid gap-4 rounded-lg border p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">{t('businessId')}</dt>
              <dd>
                <CopyableText value={business.data.signetBusinessId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('merchantId')}</dt>
              <dd>
                <CopyableText value={business.data.merchantId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('smartAccounts')}</dt>
              <dd className="space-y-1">
                {Object.entries(business.data.smartAccounts).map(([network, address]) => (
                  <div key={network} className="flex items-center gap-2">
                    <Badge variant="outline">{network}</Badge>
                    <CopyableText value={address} />
                  </div>
                ))}
              </dd>
            </div>
          </dl>
          <QueryState query={products} isEmpty={products.data?.data.length === 0}>
            {products.data ? (
              <div className="space-y-4">
                <ProductGrid products={products.data.data} />
                <TablePagination
                  page={products.data.page}
                  totalPages={getTotalPages(products.data)}
                  onPageChange={setPage}
                />
              </div>
            ) : null}
          </QueryState>
        </>
      ) : null}
    </QueryState>
  )
}
