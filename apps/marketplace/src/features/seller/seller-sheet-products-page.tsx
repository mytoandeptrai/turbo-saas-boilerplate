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
import { UploadIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useDeferredValue, useState } from 'react'

import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { ConnectPrompt } from '@/features/seller/components/connect-prompt'
import { SheetProductsTable } from '@/features/seller/components/sheet-products-table'
import { SheetUploadDialog } from '@/features/seller/components/sheet-upload-dialog'
import { useSignet } from '@/features/seller/components/signet-provider'
import { useClampPage } from '@/hooks/use-clamp-page'
import { $api } from '@/lib/api'

const PAGE_SIZE = 20
const STATUSES = ['active', 'draft'] as const
type StatusFilter = 'all' | (typeof STATUSES)[number]

/** Catalog of the connected business; a CSV upload replaces all of it */
export function SellerSheetProductsPage() {
  const t = useTranslations('seller.sheet')
  const tn = useTranslations('seller.nav')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const { business } = useSignet()
  const [search, setSearch] = useState('')
  const q = useDeferredValue(search.trim())
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [uploading, setUploading] = useState(false)

  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/products',
    {
      params: {
        query: {
          page,
          pageSize: PAGE_SIZE,
          ...(q ? { q } : {}),
          ...(status === 'all' ? {} : { status }),
        },
      },
    },
    { enabled: business !== null },
  )

  const products = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)
  const statusItems: { label: string; value: StatusFilter }[] = [
    { label: t('allStatuses'), value: 'all' },
    ...STATUSES.map((value) => ({ label: ts(value), value })),
  ]

  if (!business) return <ConnectPrompt />

  return (
    <div className="flex flex-col gap-4">
      <TablePageHeader
        title={tn('products')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
        hint={t('hint', { name: business.name })}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Input
              type="search"
              aria-label={t('search')}
              placeholder={t('search')}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-[220px]"
            />
            <Select
              items={statusItems}
              value={status}
              onValueChange={(value) => {
                setStatus((value as StatusFilter | null) ?? 'all')
                setPage(1)
              }}
            >
              <SelectTrigger className="w-[160px]" aria-label={t('columns.status')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setUploading(true)}>
              <UploadIcon /> {t('uploadCsv')}
            </Button>
          </div>
        }
      />

      <SheetProductsTable
        data={products}
        isLoading={isLoading}
        emptyText={q || status !== 'all' ? tc('empty') : t('empty')}
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {uploading ? (
        <SheetUploadDialog business={business} onClose={() => setUploading(false)} />
      ) : null}
    </div>
  )
}
