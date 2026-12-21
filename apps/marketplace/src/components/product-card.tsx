'use client'

import { Badge } from '@workspace/ui/components/badge'
import { BoxIcon, CoinsIcon, ShieldCheckIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'

import { Sparkline } from '@/components/sparkline'
import { SourceBadge } from '@/components/status-badge'
import { TryIt } from '@/components/try-it'
import { appPaths } from '@/config/app-paths'
import { useTimeAgo } from '@/hooks/use-time-ago'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

type Product = Schemas['CatalogProductDto']

const CARD =
  'group relative flex flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary/50'
// Stretches the title link over the whole card while nested controls stay clickable
const STRETCHED =
  'after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring'

function ApiCard({ product }: Readonly<{ product: Product }>) {
  const t = useTranslations('catalog')
  const format = useFormatter()
  const timeAgo = useTimeAgo()
  const { stats } = product

  return (
    <article className={CARD}>
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5 font-mono text-xs">
        <span className="font-semibold text-signal">GET</span>
        <span className="truncate text-muted-foreground">/gateway/{product.slug}</span>
        {stats.calls30d > 0 ? (
          <span
            className="ml-auto inline-flex shrink-0 items-center gap-1 text-signal"
            title={t('verifiedHint')}
          >
            <ShieldCheckIcon className="size-3.5" aria-hidden />
            {t('verified')}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <SourceBadge source={product.source} />
          <Badge variant="secondary">{product.category}</Badge>
        </div>
        <h3 className="leading-snug font-medium">
          <Link href={appPaths.products.detail.getHref(product.slug)} className={STRETCHED}>
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <dl className="flex gap-4 font-mono text-xs">
            <div>
              <dd className="text-sm font-semibold tabular-nums">
                {format.number(stats.calls30d)}
              </dd>
              <dt className="text-muted-foreground">{t('calls30d')}</dt>
            </div>
            <div>
              <dd className="text-sm font-semibold tabular-nums">
                {format.number(stats.buyers30d)}
              </dd>
              <dt className="text-muted-foreground">{t('buyers')}</dt>
            </div>
          </dl>
          <Sparkline values={stats.daily} className="w-20" />
        </div>
        <p className="text-xs text-muted-foreground">
          {stats.lastCallAt ? t('lastCall', { when: timeAgo(stats.lastCallAt) }) : t('noCallsYet')}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-4 py-3">
        <div>
          <span className="font-mono font-semibold tabular-nums">{formatUsdc(product.price)}</span>
          <span className="ml-1.5 text-xs text-muted-foreground">{t('perCall')}</span>
        </div>
        <TryIt product={product} />
      </div>
    </article>
  )
}

export function ProductCard({ product }: Readonly<{ product: Product }>) {
  const t = useTranslations('catalog')
  if (product.productType === 'api') return <ApiCard product={product} />
  const Icon = product.productType === 'ecommerce' ? BoxIcon : CoinsIcon
  const soldOut = product.productType === 'ecommerce' && product.stock === 0

  return (
    <article className={CARD}>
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
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate font-mono text-xs text-muted-foreground">{product.slug}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{t(`type.${product.productType}`)}</Badge>
        </div>
        <h3 className="leading-snug font-medium">
          <Link href={appPaths.products.detail.getHref(product.slug)} className={STRETCHED}>
            {product.name}
          </Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <div className="font-mono font-semibold tabular-nums">{formatUsdc(product.price)}</div>
            <div className="text-xs text-muted-foreground">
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
    </article>
  )
}

export function ProductGrid({ products }: Readonly<{ products: Product[] }>) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
