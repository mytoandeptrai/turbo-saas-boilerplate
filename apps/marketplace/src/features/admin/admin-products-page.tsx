'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { useDeferredValue, useState } from 'react'

import { ManagedProductsTable } from '@/components/managed-products-table'
import { QueryState } from '@/components/query-state'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { useSetProductStatus } from '@/features/admin/hooks/use-set-product-status'
import { $api } from '@/lib/api'

export function AdminProductsPage() {
  const t = useTranslations('admin.products')
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const [page, setPage] = useState(1)
  const query = $api.useQuery('get', '/api/marketplace/admin/products', {
    params: { query: { page, pageSize: 20, q: q || undefined } },
  })
  const setStatus = useSetProductStatus()

  return (
    <div className="space-y-4">
      <Input
        type="search"
        aria-label={t('search')}
        placeholder={t('search')}
        className="max-w-xs"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setPage(1)
        }}
      />
      <QueryState query={query} isEmpty={query.data?.data.length === 0}>
        {query.data ? (
          <div className="space-y-3">
            <ManagedProductsTable
              showBusiness
              products={query.data.data}
              actions={(product) => {
                if (product.status === 'draft') return null
                const next = product.status === 'hidden' ? 'active' : 'hidden'
                return (
                  <Button
                    size="sm"
                    variant={next === 'hidden' ? 'destructive' : 'outline'}
                    disabled={setStatus.isPending}
                    onClick={() =>
                      setStatus.mutate({
                        params: { path: { id: product.id } },
                        body: { status: next },
                      })
                    }
                  >
                    {next === 'hidden' ? t('hide') : t('restore')}
                  </Button>
                )
              }}
            />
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
