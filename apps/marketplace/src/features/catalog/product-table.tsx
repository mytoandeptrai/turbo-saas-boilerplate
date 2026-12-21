'use client'

import { Badge } from '@workspace/ui/components/badge'
import { buttonVariants } from '@workspace/ui/components/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useFormatter, useTranslations } from 'next-intl'
import Link from 'next/link'

import { Sparkline } from '@/components/sparkline'
import { SourceBadge } from '@/components/ui-kit'
import { TryIt } from '@/features/catalog/try-it'
import { useTimeAgo } from '@/features/catalog/use-time-ago'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

/** Dense, explorer-style listing: one row per product with its 30-day activity */
export function CatalogTable({
  products,
  ranked = false,
}: Readonly<{ products: Schemas['CatalogProductDto'][]; ranked?: boolean }>) {
  const t = useTranslations('catalog')
  const format = useFormatter()
  const timeAgo = useTimeAgo()

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            {ranked ? <TableHead className="w-10">#</TableHead> : null}
            <TableHead>{t('colProduct')}</TableHead>
            <TableHead>{t('colMerchant')}</TableHead>
            <TableHead className="text-right">{t('colPrice')}</TableHead>
            <TableHead className="text-right">{t('colCalls')}</TableHead>
            <TableHead className="text-right">{t('colBuyers')}</TableHead>
            <TableHead>{t('colActivity')}</TableHead>
            <TableHead>{t('colLastCall')}</TableHead>
            <TableHead className="sr-only">{t('colAction')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product, index) => {
            const isApi = product.productType === 'api'
            const { stats } = product
            return (
              <TableRow key={product.id}>
                {ranked ? (
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {index + 1}
                  </TableCell>
                ) : null}
                <TableCell className="min-w-64">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/products/${product.slug}`}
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
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                  {product.business.name}
                </TableCell>
                <TableCell className="text-right font-mono text-sm whitespace-nowrap tabular-nums">
                  {formatUsdc(product.price)}
                </TableCell>
                <TableCell className="text-right font-mono text-sm tabular-nums">
                  {stats.calls30d > 0 ? format.number(stats.calls30d) : '—'}
                </TableCell>
                <TableCell className="text-right font-mono text-sm tabular-nums">
                  {stats.buyers30d > 0 ? format.number(stats.buyers30d) : '—'}
                </TableCell>
                <TableCell>
                  <Sparkline values={stats.daily} />
                </TableCell>
                <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                  {timeAgo(stats.lastCallAt)}
                </TableCell>
                <TableCell className="text-right">
                  {isApi ? (
                    <TryIt product={product} />
                  ) : (
                    <Link
                      href={`/products/${product.slug}`}
                      className={buttonVariants({
                        size: 'sm',
                        variant: 'ghost',
                      })}
                    >
                      {t('view')}
                    </Link>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
