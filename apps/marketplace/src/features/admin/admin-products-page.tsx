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
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { ManagedProductsTable } from '@/components/managed-products-table'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { useSetProductStatus } from '@/features/admin/hooks/use-set-product-status'
import { useClampPage } from '@/hooks/use-clamp-page'
import { oneOf, useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'

import type { ConfirmAction } from '@/components/confirm-dialog'

const PAGE_SIZE = 20
const TYPES = ['ecommerce', 'api', 'prepaid_package'] as const
type TypeFilter = 'all' | (typeof TYPES)[number]

export function AdminProductsPage() {
  const t = useTranslations('admin.products')
  const tn = useTranslations('admin.nav')
  const tt = useTranslations('productTable')
  const tc = useTranslations('common')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const { params, q, page, search, setSearch, setPage, update } = useUrlFilters()
  const productType: TypeFilter = oneOf(TYPES, params.get('type')) ?? 'all'

  const { data, isLoading } = $api.useQuery('get', '/api/marketplace/admin/products', {
    params: {
      query: {
        page,
        pageSize: PAGE_SIZE,
        ...(q ? { q } : {}),
        ...(productType === 'all' ? {} : { productType }),
      },
    },
  })
  const setStatus = useSetProductStatus()

  const products = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)
  const typeItems: { label: string; value: TypeFilter }[] = [
    { label: tt('allTypes'), value: 'all' },
    ...TYPES.map((value) => ({ label: tt(`typeLabel.${value}`), value })),
  ]

  function handleSearchChange(event: React.ChangeEvent<HTMLInputElement>) {
    setSearch(event.target.value)
  }

  function handleTypeChange(value: TypeFilter | null) {
    update({ type: value && value !== 'all' ? value : undefined })
  }

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('products')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Input
              type="search"
              aria-label={t('search')}
              placeholder={t('search')}
              value={search}
              onChange={handleSearchChange}
              className="w-[220px]"
            />
            <Select
              items={typeItems}
              value={productType}
              onValueChange={(value) => handleTypeChange(value as TypeFilter | null)}
            >
              <SelectTrigger className="w-[160px]" aria-label={tt('type')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {typeItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <ManagedProductsTable
        showBusiness
        data={products}
        isLoading={isLoading}
        emptyText={tc('empty')}
        actions={(product) => {
          if (product.status === 'draft') return null
          const next = product.status === 'hidden' ? 'active' : 'hidden'
          return (
            <Button
              size="sm"
              variant={next === 'hidden' ? 'destructive' : 'outline'}
              disabled={setStatus.isPending}
              onClick={() => {
                const key = next === 'hidden' ? 'hideProduct' : 'restoreProduct'
                setConfirm({
                  title: tf(`${key}.title`),
                  description: tf(`${key}.description`, { name: product.name }),
                  confirmLabel: next === 'hidden' ? t('hide') : t('restore'),
                  destructive: next === 'hidden',
                  onConfirm: (close) =>
                    setStatus.mutate(
                      { params: { path: { id: product.id } }, body: { status: next } },
                      { onSuccess: close },
                    ),
                })
              }}
            >
              {next === 'hidden' ? t('hide') : t('restore')}
            </Button>
          )
        }}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <ConfirmDialog
        action={confirm}
        pending={setStatus.isPending}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}
