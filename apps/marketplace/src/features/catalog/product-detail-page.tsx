'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import { Card, CardContent } from '@workspace/ui/components/card'
import { Input } from '@workspace/ui/components/input'
import { ShieldCheckIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { QueryState } from '@/components/query-state'
import { SourceBadge } from '@/components/status-badge'
import { TryIt } from '@/components/try-it'
import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { ApiDocs, ApiStats } from '@/features/catalog/components/api-docs'
import { useCurrentUser } from '@/hooks/use-has-role'
import { useTopUp } from '@/hooks/use-top-up'
import { $api } from '@/lib/api'
import { addToCart } from '@/lib/cart'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'

function Row({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

function Purchase({ product }: Readonly<{ product: Schemas['CatalogProductDto'] }>) {
  const t = useTranslations('product')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const router = useRouter()
  const user = useCurrentUser()
  const [quantity, setQuantity] = useState(1)
  const topUp = useTopUp()

  if (product.productType === 'api') {
    return (
      <div className="flex flex-wrap gap-2">
        <Link
          href={appPaths.playground.getHref(product.slug)}
          className={buttonVariants({ size: 'lg' })}
        >
          {t('tryInPlayground')}
        </Link>
        <TryIt product={product} size="lg" />
      </div>
    )
  }

  if (product.productType === 'prepaid_package') {
    const buy = () => {
      if (!user) {
        router.push(appPaths.auth.login.getHref(appPaths.products.detail.getHref(product.slug)))
        return
      }
      setConfirm({
        title: tf('buyCredits.title'),
        description: tf('buyCredits.description', {
          name: product.name,
          amount: formatUsdc(product.price),
        }),
        confirmLabel: tf('buyCredits.confirm'),
        onConfirm: (close) =>
          topUp.mutate(
            { body: { slug: product.slug, expectedPrice: product.price } },
            {
              onSuccess: (result) => {
                close()
                toast.success(
                  t('creditsAdded', { count: result.creditsAdded, balance: result.balance }),
                )
              },
              onError: () => {
                close()
                router.refresh()
              },
            },
          ),
      })
    }
    return (
      <>
        <Button size="lg" disabled={topUp.isPending} onClick={buy}>
          {topUp.isPending ? t('paying') : t('buyCredits', { count: product.credits ?? 0 })}
        </Button>
        <ConfirmDialog
          action={confirm}
          pending={topUp.isPending}
          onClose={() => setConfirm(null)}
        />
      </>
    )
  }

  const stock = product.stock ?? 0
  if (stock === 0) {
    return (
      <Button size="lg" disabled>
        {t('soldOut')}
      </Button>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        aria-label={t('quantity')}
        className="w-20"
        min={1}
        max={stock}
        value={quantity}
        onChange={(event) =>
          setQuantity(Math.min(stock, Math.max(1, Math.trunc(Number(event.target.value)) || 1)))
        }
      />
      <Button
        size="lg"
        onClick={() => {
          addToCart(
            {
              slug: product.slug,
              name: product.name,
              price: product.price,
              imageUrl: product.imageUrl,
              businessName: product.business.name,
            },
            quantity,
          )
          toast.success(t('addedToCart', { name: product.name }), {
            action: { label: t('viewCart'), onClick: () => router.push(appPaths.cart.href) },
          })
        }}
      >
        {t('addToCart')}
      </Button>
    </div>
  )
}

export function ProductDetailPage() {
  const t = useTranslations('product')
  const tc = useTranslations('catalog')
  const { slug } = useParams<{ slug: string }>()
  const query = $api.useQuery('get', '/api/marketplace/products/{slug}', {
    params: { path: { slug } },
  })
  const product = query.data

  return (
    <QueryState query={query}>
      {product ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-6">
            {product.imageUrl ? (
              <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-muted">
                <Image
                  src={product.imageUrl}
                  alt={product.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 60vw, 100vw"
                  className="object-cover"
                />
              </div>
            ) : null}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{tc(`type.${product.productType}`)}</Badge>
                <SourceBadge source={product.source} />
                <Badge variant="outline">{product.category}</Badge>
                {product.productType === 'api' && product.stats.calls30d > 0 ? (
                  <Badge variant="outline" className="gap-1 border-signal/40 text-signal">
                    <ShieldCheckIcon aria-hidden />
                    {tc('verified')}
                  </Badge>
                ) : null}
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">{product.name}</h1>
              <p className="text-muted-foreground">{product.description}</p>
            </div>

            {product.productType === 'api' && product.endpoint ? (
              <>
                <ApiStats product={product} />
                <ApiDocs product={product} />
              </>
            ) : null}
          </div>

          <Card className="h-fit lg:sticky lg:top-20">
            <CardContent className="space-y-4">
              <div>
                <div className="text-3xl font-semibold tabular-nums">
                  {formatUsdc(product.price)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {product.productType === 'api' ? tc('perCall') : null}
                  {product.productType === 'api' && product.credits
                    ? ` · ${t('orCredits', { count: product.credits })}`
                    : null}
                  {product.productType === 'ecommerce'
                    ? tc('inStock', { count: product.stock ?? 0 })
                    : null}
                  {product.productType === 'prepaid_package'
                    ? tc('creditsIncluded', { count: product.credits ?? 0 })
                    : null}
                </div>
              </div>
              <Purchase product={product} />
              <dl className="divide-y border-t">
                <Row label={t('merchant')}>
                  {features.multiMerchant ? (
                    <Link
                      href={appPaths.merchants.detail.getHref(product.business.slug)}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {product.business.name}
                    </Link>
                  ) : (
                    product.business.name
                  )}
                </Row>
                <Row label={t('businessId')}>
                  <CopyableText value={product.business.signetBusinessId} />
                </Row>
                <Row label={t('productId')}>
                  <CopyableText value={product.slug} full />
                </Row>
                <Row label={t('network')}>{product.network}</Row>
                {product.productType === 'api' ? (
                  <>
                    <Row label={t('protocol')}>
                      x402 · exact{product.credits ? ' · credit' : ''}
                    </Row>
                    <Row label={t('facilitator')}>Signet (mock)</Row>
                    <Row label={t('upstream')}>{t('upstreamPrivate')}</Row>
                  </>
                ) : null}
                <Row label={t('payTo')}>
                  <CopyableText value={product.payTo} />
                </Row>
              </dl>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </QueryState>
  )
}
