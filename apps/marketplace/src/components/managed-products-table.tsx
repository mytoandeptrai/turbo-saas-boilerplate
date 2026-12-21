'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { DataTable } from '@/components/data-table/data-table'
import { SourceBadge, StatusBadge } from '@/components/status-badge'
import { appPaths } from '@/config/app-paths'
import { formatBps, formatTtl, formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'
import type { ReactNode } from 'react'

type Product = Schemas['ManagedProductDto']

/** Product list with upstream configuration, for sellers and admins */
export function ManagedProductsTable({
  data,
  isLoading,
  emptyText,
  showBusiness = false,
  actions,
}: Readonly<{
  data: Product[]
  isLoading?: boolean
  emptyText?: string
  showBusiness?: boolean
  actions: (product: Product) => ReactNode
}>) {
  const t = useTranslations('productTable')

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: 'name',
      header: t('product'),
      cell: ({ row: { original: product } }) => (
        <>
          <Link
            href={appPaths.products.detail.getHref(product.slug)}
            className="font-medium hover:text-primary"
          >
            {product.name}
          </Link>
          <div className="font-mono text-xs text-muted-foreground">{product.slug}</div>
        </>
      ),
    },
    ...(showBusiness
      ? [
          {
            id: 'business',
            header: t('merchant'),
            cell: ({ row }) => (
              <div className="max-w-40 truncate">{row.original.business.name}</div>
            ),
          } satisfies ColumnDef<Product>,
        ]
      : []),
    {
      accessorKey: 'productType',
      header: t('type'),
      cell: ({ row: { original: product } }) => (
        <div className="flex items-center gap-1">
          <Badge variant="secondary">{t(`typeLabel.${product.productType}`)}</Badge>
          <SourceBadge source={product.source} />
        </div>
      ),
    },
    {
      accessorKey: 'price',
      header: () => <div className="text-right">{t('price')}</div>,
      cell: ({ row }) => (
        <div className="text-right whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.price)}
        </div>
      ),
    },
    {
      id: 'details',
      header: t('details'),
      cell: ({ row: { original: product } }) => (
        <div className="max-w-72 text-xs whitespace-normal text-muted-foreground">
          {product.productType === 'ecommerce' ? t('stock', { count: product.stock ?? 0 }) : null}
          {product.productType === 'prepaid_package'
            ? t('credits', { count: product.credits ?? 0 })
            : null}
          {product.apiSource ? (
            <div className="space-y-0.5">
              <div className="truncate font-mono" title={product.apiSource.upstreamUrl}>
                {product.apiSource.upstreamUrl}
              </div>
              <div>
                {[
                  product.apiSource.providerName,
                  product.source === 'C' && typeof product.apiSource.shareBps === 'number'
                    ? t('share', { share: formatBps(product.apiSource.shareBps) })
                    : null,
                  product.source !== 'C' && product.apiSource.unitCost !== '0'
                    ? t('cost', { cost: formatUsdc(product.apiSource.unitCost) })
                    : null,
                  t('ttl', { ttl: formatTtl(product.apiSource.cacheTtl) }),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: () => <div className="text-right">{t('actions')}</div>,
      cell: ({ row }) => <div className="flex justify-end gap-1">{actions(row.original)}</div>,
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}
