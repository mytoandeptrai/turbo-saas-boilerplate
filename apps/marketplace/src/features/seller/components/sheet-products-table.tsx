'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { CopyableText } from '@/components/copyable-text'
import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { StatusBadge } from '@/components/status-badge'
import { appPaths } from '@/config/app-paths'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Product = Schemas['ManagedProductDto']

/** Products of the connected business as they were uploaded in the sheet */
export function SheetProductsTable({
  data,
  isLoading,
  emptyText,
}: Readonly<{ data: Product[]; isLoading?: boolean; emptyText?: string }>) {
  const t = useTranslations('seller.sheet.columns')

  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: 'name',
      header: t('product'),
      cell: ({ row: { original: product } }) => (
        <>
          {product.status === 'active' ? (
            <Link
              href={appPaths.products.detail.getHref(product.slug)}
              className="font-medium hover:text-primary"
            >
              {product.name}
            </Link>
          ) : (
            <span className="font-medium">{product.name}</span>
          )}
          <div className="font-mono text-xs text-muted-foreground">{product.slug}</div>
        </>
      ),
    },
    {
      accessorKey: 'category',
      header: t('category'),
      cell: ({ row: { original: product } }) => (
        <div className="flex max-w-56 flex-wrap items-center gap-1">
          {product.category ? <Badge variant="secondary">{product.category}</Badge> : null}
          {product.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>
      ),
    },
    {
      accessorKey: 'price',
      header: () => <AlignRight>{t('price')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.price)}
        </div>
      ),
    },
    {
      accessorKey: 'payTo',
      header: t('payTo'),
      cell: ({ row }) => <CopyableText value={row.original.payTo} />,
    },
    {
      id: 'upstream',
      header: t('upstream'),
      cell: ({ row: { original: product } }) => (
        <div className="max-w-80 space-y-0.5 text-xs">
          <div className="truncate font-mono" title={product.apiSource?.upstreamUrl}>
            <span className="font-semibold text-signal">{product.httpMethod}</span>{' '}
            {product.apiSource?.upstreamUrl ?? '—'}
          </div>
          <div className="flex flex-wrap gap-1 text-muted-foreground">
            {product.apiSource?.authHeader ? (
              <span>{t('auth', { header: product.apiSource.authHeader })}</span>
            ) : null}
            {product.dynamic ? (
              <span>
                {t('dynamic')}
                {product.dynamicExamples.length > 0
                  ? `: ${product.dynamicExamples.join(', ')}`
                  : ''}
              </span>
            ) : null}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: t('status'),
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ]

  return <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
}
