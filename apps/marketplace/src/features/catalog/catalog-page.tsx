'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { LayoutGridIcon, SearchIcon, TableIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

import { NativeSelect } from '@/components/native-select'
import { ProductGrid } from '@/components/product-card'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { CatalogHero } from '@/features/catalog/components/catalog-hero'
import { CatalogTable } from '@/features/catalog/components/catalog-table'
import { $api } from '@/lib/api'

const TYPES = ['ecommerce', 'api', 'prepaid_package'] as const
const SOURCES = ['A', 'B', 'C'] as const
const SORTS = ['newest', 'popular', 'price_asc', 'price_desc'] as const
const VIEWS = [
  { key: 'grid', icon: LayoutGridIcon },
  { key: 'table', icon: TableIcon },
] as const
type ProductType = (typeof TYPES)[number]
type Source = (typeof SOURCES)[number]

const oneOf = <T extends string>(options: readonly T[], value: string | null): T | undefined =>
  options.find((option) => option === value)

function Catalog() {
  const t = useTranslations('catalog')
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get('q') ?? ''
  const productType = oneOf<ProductType>(TYPES, params.get('type'))
  const source = oneOf<Source>(SOURCES, params.get('source'))
  const sort = oneOf(SORTS, params.get('sort')) ?? 'newest'
  const view = params.get('view') === 'table' ? 'table' : 'grid'
  const category = params.get('category') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [search, setSearch] = useState(q)

  // Filters live in the URL so results can be shared and survive reloads
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      if (value && !(key === 'page' && value === '1')) next.set(key, value)
      else next.delete(key)
    }
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }

  useEffect(() => {
    if (search === q) return
    const timer = setTimeout(() => update({ q: search.trim() || undefined }), 300)
    return () => clearTimeout(timer)
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- debounce only reacts to typing
  }, [search])

  const products = $api.useQuery('get', '/api/marketplace/products', {
    params: {
      query: {
        page,
        pageSize: 12,
        q: q || undefined,
        productType,
        source: productType === 'api' || !productType ? source : undefined,
        category: category || undefined,
        sort,
      },
    },
  })
  const categories = $api.useQuery('get', '/api/marketplace/categories')

  return (
    <>
      {params.size === 0 ? <CatalogHero /> : null}
      <TablePageHeader title={t('title')} description={t('description')} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t('search')}
            placeholder={t('search')}
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <NativeSelect
          aria-label={t('category')}
          value={category}
          onChange={(event) => update({ category: event.target.value || undefined })}
        >
          <option value="">{t('allCategories')}</option>
          {categories.data?.data.map((item) => (
            <option key={item.category} value={item.category}>
              {item.category} ({item.count})
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('dataSource')}
          value={source ?? ''}
          disabled={Boolean(productType) && productType !== 'api'}
          onChange={(event) => update({ source: event.target.value || undefined })}
        >
          <option value="">{t('allSources')}</option>
          {SOURCES.map((item) => (
            <option key={item} value={item}>
              {t(`sourceOption.${item}`)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('sort')}
          value={sort}
          onChange={(event) =>
            update({ sort: event.target.value === 'newest' ? undefined : event.target.value })
          }
        >
          {SORTS.map((item) => (
            <option key={item} value={item}>
              {t(`sortOption.${item}`)}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label={t('productType')} className="flex flex-wrap gap-2">
          {([undefined, ...TYPES] as const).map((type) => (
            <Button
              key={type ?? 'all'}
              size="sm"
              variant={productType === type ? 'default' : 'outline'}
              aria-pressed={productType === type}
              onClick={() => update({ type, source: type && type !== 'api' ? undefined : source })}
            >
              {type ? t(`type.${type}`) : t('allTypes')}
            </Button>
          ))}
        </div>
        <div role="group" aria-label={t('view')} className="flex gap-1">
          {VIEWS.map(({ key, icon: Icon }) => (
            <Button
              key={key}
              size="icon-sm"
              variant={view === key ? 'secondary' : 'ghost'}
              aria-pressed={view === key}
              aria-label={t(`viewOption.${key}`)}
              title={t(`viewOption.${key}`)}
              onClick={() => update({ view: key === 'grid' ? undefined : key, page: String(page) })}
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
      <QueryState
        query={products}
        isEmpty={products.data?.data.length === 0}
        emptyLabel={t('noResults')}
      >
        {products.data ? (
          <div className="space-y-4">
            {view === 'table' ? (
              <CatalogTable products={products.data.data} />
            ) : (
              <ProductGrid products={products.data.data} />
            )}
            <TablePagination
              page={products.data.page}
              totalPages={getTotalPages(products.data)}
              onPageChange={(next) => update({ page: next > 1 ? String(next) : undefined })}
            />
          </div>
        ) : null}
      </QueryState>
    </>
  )
}

export function CatalogPage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  )
}
