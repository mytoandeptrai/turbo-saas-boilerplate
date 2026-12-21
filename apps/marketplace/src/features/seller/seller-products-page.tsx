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
import { PencilIcon, PlusIcon, Trash2Icon, UploadIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useDeferredValue, useState } from 'react'

import { ManagedProductsTable } from '@/components/managed-products-table'
import { QueryState } from '@/components/query-state'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { CsvImportDialog } from '@/features/seller/components/csv-import-dialog'
import { ProductFormDialog } from '@/features/seller/components/product-form-dialog'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useDeleteProduct } from '@/features/seller/hooks/use-delete-product'
import { $api } from '@/lib/api'

import type { Schemas } from '@/lib/api'

type Product = Schemas['ManagedProductDto']
type DialogState =
  | { kind: 'form'; product: Product | null }
  | { kind: 'csv' }
  | { kind: 'delete'; product: Product }
  | null

export function SellerProductsPage() {
  const t = useTranslations('seller.products')
  const { business } = useSeller()
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const [page, setPage] = useState(1)
  const [dialog, setDialog] = useState<DialogState>(null)
  const canList = business.status === 'active'

  const query = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/products', {
    params: { path: { businessId: business.id }, query: { page, pageSize: 20, q: q || undefined } },
  })
  const remove = useDeleteProduct()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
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
        <div className="ml-auto flex gap-2">
          <Button variant="outline" disabled={!canList} onClick={() => setDialog({ kind: 'csv' })}>
            <UploadIcon /> {t('importCsv')}
          </Button>
          <Button disabled={!canList} onClick={() => setDialog({ kind: 'form', product: null })}>
            <PlusIcon /> {t('add')}
          </Button>
        </div>
      </div>

      <QueryState query={query} isEmpty={query.data?.data.length === 0} emptyLabel={t('empty')}>
        {query.data ? (
          <div className="space-y-3">
            <ManagedProductsTable
              products={query.data.data}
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
            <TablePagination
              page={query.data.page}
              totalPages={getTotalPages(query.data)}
              onPageChange={setPage}
            />
          </div>
        ) : null}
      </QueryState>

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
            <AlertDialogCancel>{t('keep')}</AlertDialogCancel>
            <AlertDialogAction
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
