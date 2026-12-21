'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { useDeferredValue, useState } from 'react'
import { toast } from 'sonner'

import { ProductTable } from '@/components/product-table'
import { Pager, QueryState } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'

export default function AdminProductsPage() {
  const t = useTranslations('admin.products')
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const [page, setPage] = useState(1)
  const query = api.useQuery('get', '/api/marketplace/admin/products', {
    params: { query: { page, pageSize: 20, q: q || undefined } },
  })
  const setStatus = api.useMutation('patch', '/api/marketplace/admin/products/{id}/status')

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
            <ProductTable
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
                      setStatus.mutate(
                        { params: { path: { id: product.id } }, body: { status: next } },
                        {
                          onSuccess: () => {
                            toast.success(t('updated'))
                            void invalidate('/api/marketplace')
                          },
                          onError: (error) => toast.error(errorMessage(error)),
                        },
                      )
                    }
                  >
                    {next === 'hidden' ? t('hide') : t('restore')}
                  </Button>
                )
              }}
            />
            <Pager
              page={query.data.page}
              hasMore={query.data.hasMore}
              total={query.data.total}
              onPage={setPage}
            />
          </div>
        ) : null}
      </QueryState>
    </div>
  )
}
