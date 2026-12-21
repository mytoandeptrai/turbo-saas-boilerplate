'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { LayoutGridIcon, SearchIcon, TableIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'

import { ProductGrid } from '@/components/product-card'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { features } from '@/config/features'
import { CatalogHero } from '@/features/catalog/components/catalog-hero'
import { CatalogTable } from '@/features/catalog/components/catalog-table'
import { $api } from '@/lib/api'

const ALL_TYPES = ['ecommerce', 'api', 'prepaid_package'] as const
/** Product types of switched-off features are neither offered nor accepted from the URL */
const TYPES = ALL_TYPES.filter(
  (type) => type === 'api' || (type === 'ecommerce' ? features.ecommerce : features.credits),
)
const SOURCES = ['A', 'B', 'C'] as const
const SORTS = ['newest', 'popular', 'price_asc', 'price_desc'] as const
const VIEWS = [
  { key: 'grid', icon: LayoutGridIcon },
  { key: 'table', icon: TableIcon },
] as const
type ProductType = (typeof ALL_TYPES)[number]
type Source = (typeof SOURCES)[number]

/** Select value standing for "no filter"; never sent to the API */
const ALL = 'all'
const toParam = (value: string | null) => (value && value !== ALL ? value : undefined)

const oneOf = <T extends string>(options: readonly T[], value: string | null): T | undefined =>
  options.find((option) => option === value)

function Catalog() {
  const t = useTranslations('catalog')
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  const q = params.get('q') ?? ''
  const productType = oneOf<ProductType>(TYPES, params.get('type'))
  const source = features.sourcing ? oneOf<Source>(SOURCES, params.get('source')) : undefined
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

  const categoryItems = [
    { label: t('allCategories'), value: ALL },
    ...(categories.data?.data ?? []).map((item) => ({
      label: `${item.category} (${item.count})`,
      value: item.category,
    })),
  ]
  const sourceItems = [
    { label: t('allSources'), value: ALL },
    ...SOURCES.map((value) => ({
      label: t(`sourceOption.${value}`),
      value: value as string,
    })),
  ]
  const sortItems = SORTS.map((value) => ({
    label: t(`sortOption.${value}`),
    value,
  }))

  return (
    <>
      {params.size === 0 ? <CatalogHero /> : null}
      <TablePageHeader
        title={t('title')}
        description={ONLY_DATA_APIS ? t('descriptionApis') : t('description')}
      />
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
        <Select
          items={categoryItems}
          value={category || ALL}
          onValueChange={(value) => update({ category: toParam(value) })}
        >
          <SelectTrigger className="w-[180px]" aria-label={t('category')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {categoryItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {features.sourcing ? (
          <Select
            items={sourceItems}
            value={source ?? ALL}
            disabled={Boolean(productType) && productType !== 'api'}
            onValueChange={(value) => update({ source: toParam(value) })}
          >
            <SelectTrigger className="w-[220px]" aria-label={t('dataSource')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sourceItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
        <Select
          items={sortItems}
          value={sort}
          onValueChange={(value) =>
            update({ sort: !value || value === 'newest' ? undefined : value })
          }
        >
          <SelectTrigger className="w-[180px]" aria-label={t('sort')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {ONLY_DATA_APIS ? (
          <span />
        ) : (
          <div role="group" aria-label={t('productType')} className="flex flex-wrap gap-2">
            {[undefined, ...TYPES].map((type) => (
              <Button
                key={type ?? 'all'}
                size="sm"
                variant={productType === type ? 'default' : 'outline'}
                aria-pressed={productType === type}
                onClick={() =>
                  update({
                    type,
                    source: type && type !== 'api' ? undefined : source,
                  })
                }
              >
                {type ? t(`type.${type}`) : t('allTypes')}
              </Button>
            ))}
          </div>
        )}
        <div role="group" aria-label={t('view')} className="flex gap-1">
          {VIEWS.map(({ key, icon: Icon }) => (
            <Button
              key={key}
              size="icon-sm"
              variant={view === key ? 'secondary' : 'ghost'}
              aria-pressed={view === key}
              aria-label={t(`viewOption.${key}`)}
              title={t(`viewOption.${key}`)}
              onClick={() =>
                update({
                  view: key === 'grid' ? undefined : key,
                  page: String(page),
                })
              }
            >
              <Icon />
            </Button>
          ))}
        </div>
      </div>
      {view === 'table' ? (
        <CatalogTable
          data={products.data?.data ?? []}
          isLoading={products.isLoading}
          emptyText={t('noResults')}
        />
      ) : (
        <QueryState
          query={products}
          isEmpty={products.data?.data.length === 0}
          emptyLabel={t('noResults')}
        >
          <ProductGrid products={products.data?.data ?? []} />
        </QueryState>
      )}
      <TablePagination
        page={page}
        totalPages={getTotalPages(products.data)}
        onPageChange={(next) => update({ page: next > 1 ? String(next) : undefined })}
      />
    </>
  )
}

const ONLY_DATA_APIS = !features.ecommerce && !features.credits

export function CatalogPage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  )
}
