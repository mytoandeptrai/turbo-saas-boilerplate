'use client'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@workspace/ui/components/alert-dialog'
import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { PencilIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ManagedProductsTable } from '@/components/managed-products-table'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { CsvImportDialog } from '@/features/seller/components/csv-import-dialog'
import { ProductFormDialog } from '@/features/seller/components/product-form-dialog'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useDeleteProduct } from '@/features/seller/hooks/use-delete-product'
import { useClampPage } from '@/hooks/use-clamp-page'
import { oneOf, useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'

import type { Schemas } from '@/lib/api'

type Product = Schemas['ManagedProductDto']

const PAGE_SIZE = 20
const TYPES = ['ecommerce', 'api', 'prepaid_package'] as const
type TypeFilter = 'all' | (typeof TYPES)[number]
type DialogState =
  | { kind: 'form'; product: Product | null }
  | { kind: 'csv' }
  | { kind: 'delete'; product: Product }
  | null

export function SellerProductsPage() {
  const t = useTranslations('seller.products')
  const tn = useTranslations('seller.nav')
  const tt = useTranslations('productTable')
  const tc = useTranslations('common')
  const { business } = useSeller()
  const { params, q, page, search, setSearch, setPage, update } = useUrlFilters()
  const productType: TypeFilter = oneOf(TYPES, params.get('type')) ?? 'all'
  const [dialog, setDialog] = useState<DialogState>(null)
  const canList = business.status === 'active'

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/products',
    {
      params: {
        path: { businessId: business.id },
        query: {
          page,
          pageSize: PAGE_SIZE,
          ...(q ? { q } : {}),
          ...(productType === 'all' ? {} : { productType }),
        },
      },
    },
  )
  const remove = useDeleteProduct()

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
            <Button
              variant="outline"
              disabled={!canList}
              onClick={() => setDialog({ kind: 'csv' })}
            >
              <UploadIcon /> {t('importCsv')}
            </Button>
            <Button disabled={!canList} onClick={() => setDialog({ kind: 'form', product: null })}>
              <PlusIcon /> {t('add')}
            </Button>
          </div>
        }
      />

      <ManagedProductsTable
        data={products}
        isLoading={isLoading}
        emptyText={q || productType !== 'all' ? tc('empty') : t('empty')}
        actions={(product) => (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('edit', { name: product.name })}
              onClick={() => setDialog({ kind: 'form', product })}
            >
              <PencilIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('delete', { name: product.name })}
              onClick={() => setDialog({ kind: 'delete', product })}
            >
              <Trash2Icon />
            </Button>
          </>
        )}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {dialog?.kind === 'form' ? (
        <ProductFormDialog
          business={business}
          product={dialog.product}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === 'csv' ? (
        <CsvImportDialog business={business} onClose={() => setDialog(null)} />
      ) : null}
      <AlertDialog
        open={dialog?.kind === 'delete'}
        onOpenChange={(open) => (open ? undefined : setDialog(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteConfirm', { name: dialog?.kind === 'delete' ? dialog.product.name : '' })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>{t('keep')}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (dialog?.kind !== 'delete') return
                remove.mutate(
                  { params: { path: { productId: dialog.product.id } } },
                  { onSuccess: () => setDialog(null) },
                )
              }}
            >
              {t('confirmDelete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
