'use client'

import { Badge } from '@workspace/ui/components/badge'
import { BoxIcon, CoinsIcon, DatabaseIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'

import { SourceBadge } from '@/components/ui-kit'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

const TYPE_ICON = { api: DatabaseIcon, ecommerce: BoxIcon, prepaid_package: CoinsIcon }

export function ProductCard({ product }: Readonly<{ product: Schemas['ProductDto'] }>) {
  const t = useTranslations('catalog')
  const Icon = TYPE_ICON[product.productType]
  const soldOut = product.productType === 'ecommerce' && product.stock === 0

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {product.imageUrl ? (
        <div className="relative aspect-[16/9] bg-muted">
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
          {soldOut ? (
            <Badge variant="secondary" className="absolute top-2 right-2">
              {t('soldOut')}
            </Badge>
          ) : null}
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-3">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate font-mono text-xs text-muted-foreground">
            {product.productType === 'api' ? `GET /gateway/${product.slug}` : product.slug}
          </span>
          <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
            {product.network}
          </span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{t(`type.${product.productType}`)}</Badge>
          <SourceBadge source={product.source} />
        </div>
        <h3 className="leading-snug font-medium group-hover:text-primary">{product.name}</h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <div className="font-semibold tabular-nums">{formatUsdc(product.price)}</div>
            <div className="text-xs text-muted-foreground">
              {product.productType === 'api' ? t('perCall') : null}
              {product.productType === 'prepaid_package'
                ? t('creditsIncluded', { count: product.credits ?? 0 })
                : null}
              {product.productType === 'ecommerce' && !soldOut
                ? t('inStock', { count: product.stock ?? 0 })
                : null}
            </div>
          </div>
          <span className="truncate text-xs text-muted-foreground">{product.business.name}</span>
        </div>
      </div>
    </Link>
  )
}

export function ProductGrid({ products }: Readonly<{ products: Schemas['ProductDto'][] }>) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
