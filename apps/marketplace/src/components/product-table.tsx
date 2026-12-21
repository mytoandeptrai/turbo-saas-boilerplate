'use client'

import { Badge } from '@workspace/ui/components/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { SourceBadge, StatusBadge } from '@/components/ui-kit'
import { formatBps, formatTtl, formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'
import type { ReactNode } from 'react'

type Product = Schemas['ManagedProductDto']

/** Product list with upstream configuration, for sellers and admins */
export function ProductTable({
  products,
  showBusiness = false,
  actions,
}: Readonly<{
  products: Product[]
  showBusiness?: boolean
  actions: (product: Product) => ReactNode
}>) {
  const t = useTranslations('productTable')

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('product')}</TableHead>
            {showBusiness ? <TableHead>{t('merchant')}</TableHead> : null}
            <TableHead>{t('type')}</TableHead>
            <TableHead className="text-right">{t('price')}</TableHead>
            <TableHead>{t('details')}</TableHead>
            <TableHead>{t('status')}</TableHead>
            <TableHead className="text-right">{t('actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              <TableCell>
                <Link href={`/products/${product.slug}`} className="font-medium hover:text-primary">
                  {product.name}
                </Link>
                <div className="font-mono text-xs text-muted-foreground">{product.slug}</div>
              </TableCell>
              {showBusiness ? (
                <TableCell className="max-w-40 truncate">{product.business.name}</TableCell>
              ) : null}
              <TableCell>
                <div className="flex items-center gap-1">
                  <Badge variant="secondary">{t(`typeLabel.${product.productType}`)}</Badge>
                  <SourceBadge source={product.source} />
                </div>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap tabular-nums">
                {formatUsdc(product.price)}
              </TableCell>
              <TableCell className="max-w-72 text-xs text-muted-foreground">
                {product.productType === 'ecommerce'
                  ? t('stock', { count: product.stock ?? 0 })
                  : null}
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
              </TableCell>
              <TableCell>
                <StatusBadge status={product.status} />
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">{actions(product)}</div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
