'use client'

import { Badge } from '@workspace/ui/components/badge'
import { buttonVariants } from '@workspace/ui/components/button'
import { useFormatter, useTranslations } from 'next-intl'
import Link from 'next/link'

import { AlignRight } from '@/components/data-table/align-right'
import { DataTable } from '@/components/data-table/data-table'
import { Sparkline } from '@/components/sparkline'
import { SourceBadge } from '@/components/status-badge'
import { TryIt } from '@/components/try-it'
import { appPaths } from '@/config/app-paths'
import { useTimeAgo } from '@/hooks/use-time-ago'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ColumnDef } from '@tanstack/react-table'

type Product = Schemas['CatalogProductDto']

/** Dense, explorer-style listing: one row per product with its 30-day activity */
export function CatalogTable({
  data,
  isLoading,
  emptyText,
  ranked = false,
}: Readonly<{ data: Product[]; isLoading?: boolean; emptyText?: string; ranked?: boolean }>) {
  const t = useTranslations('catalog')
  const format = useFormatter()
  const timeAgo = useTimeAgo()
  const count = (value: number) => (
    <div className="text-right font-mono text-sm tabular-nums">
      {value > 0 ? format.number(value) : '—'}
    </div>
  )

  const rankColumns: ColumnDef<Product>[] = ranked
    ? [
        {
          id: 'rank',
          header: '#',
          cell: ({ row }) => (
            <div className="w-6 font-mono text-xs text-muted-foreground">{row.index + 1}</div>
          ),
        },
      ]
    : []

  const columns: ColumnDef<Product>[] = [
    ...rankColumns,
    {
      accessorKey: 'name',
      header: t('colProduct'),
      cell: ({ row: { original: product } }) => {
        const isApi = product.productType === 'api'
        return (
          <div className="min-w-64">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={appPaths.products.detail.getHref(product.slug)}
                className="font-medium hover:text-primary hover:underline"
              >
                {product.name}
              </Link>
              {isApi ? (
                <SourceBadge source={product.source} />
              ) : (
                <Badge variant="secondary">{t(`type.${product.productType}`)}</Badge>
              )}
            </div>
            <div className="font-mono text-xs text-muted-foreground">
              {isApi ? `GET /gateway/${product.slug}` : product.category}
            </div>
          </div>
        )
      },
    },
    {
      id: 'business',
      header: t('colMerchant'),
      cell: ({ row }) => (
        <div className="text-sm whitespace-nowrap text-muted-foreground">
          {row.original.business.name}
        </div>
      ),
    },
    {
      accessorKey: 'price',
      header: () => <AlignRight>{t('colPrice')}</AlignRight>,
      cell: ({ row }) => (
        <div className="text-right font-mono text-sm whitespace-nowrap tabular-nums">
          {formatUsdc(row.original.price)}
        </div>
      ),
    },
    {
      id: 'calls',
      header: () => <AlignRight>{t('colCalls')}</AlignRight>,
      cell: ({ row }) => count(row.original.stats.calls30d),
    },
    {
      id: 'buyers',
      header: () => <AlignRight>{t('colBuyers')}</AlignRight>,
      cell: ({ row }) => count(row.original.stats.buyers30d),
    },
    {
      id: 'activity',
      header: t('colActivity'),
      cell: ({ row }) => <Sparkline values={row.original.stats.daily} />,
    },
    {
      id: 'lastCall',
      header: t('colLastCall'),
      cell: ({ row }) => (
        <div className="text-xs whitespace-nowrap text-muted-foreground">
          {timeAgo(row.original.stats.lastCallAt)}
        </div>
      ),
    },
    {
      id: 'action',
      header: () => <span className="sr-only">{t('colAction')}</span>,
      cell: ({ row: { original: product } }) => (
        <div className="text-right">
          {product.productType === 'api' ? (
            <TryIt product={product} />
          ) : (
            <Link
              href={appPaths.products.detail.getHref(product.slug)}
              className={buttonVariants({ size: 'sm', variant: 'ghost' })}
            >
              {t('view')}
            </Link>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="rounded-md bg-card">
      <DataTable columns={columns} data={data} isLoading={isLoading} emptyText={emptyText} />
    </div>
  )
}
