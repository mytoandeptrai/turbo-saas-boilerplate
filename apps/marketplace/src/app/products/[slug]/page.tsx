'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { JsonBlock, Mono, QueryState, SourceBadge } from '@/components/ui-kit'
import { API_URL, api, errorMessage, invalidate } from '@/lib/api'
import { addToCart } from '@/lib/cart'
import { formatUsdc } from '@/lib/format'
import { useSession } from '@/lib/session'

import type { Schemas } from '@/lib/api'

function Row({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

function Purchase({ product }: Readonly<{ product: Schemas['ProductDto'] }>) {
  const t = useTranslations('product')
  const router = useRouter()
  const session = useSession()
  const [quantity, setQuantity] = useState(1)
  const topUp = api.useMutation('post', '/api/marketplace/credits/top-up')

  if (product.productType === 'api') {
    return (
      <Link href={`/playground?product=${product.slug}`} className={buttonVariants({ size: 'lg' })}>
        {t('tryInPlayground')}
      </Link>
    )
  }

  if (product.productType === 'prepaid_package') {
    const buy = () => {
      if (!session) {
        router.push(`/login?next=${encodeURIComponent(`/products/${product.slug}`)}`)
        return
      }
      topUp.mutate(
        { body: { slug: product.slug } },
        {
          onSuccess: (result) => {
            toast.success(
              t('creditsAdded', { count: result.creditsAdded, balance: result.balance }),
            )
            void invalidate('/api/marketplace/credits', '/api/marketplace/transactions')
          },
          onError: (error) => toast.error(errorMessage(error)),
        },
      )
    }
    return (
      <Button size="lg" disabled={topUp.isPending} onClick={buy}>
        {topUp.isPending ? t('paying') : t('buyCredits', { count: product.credits ?? 0 })}
      </Button>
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
            action: { label: t('viewCart'), onClick: () => router.push('/cart') },
          })
        }}
      >
        {t('addToCart')}
      </Button>
    </div>
  )
}

export default function ProductPage() {
  const t = useTranslations('product')
  const tc = useTranslations('catalog')
  const { slug } = useParams<{ slug: string }>()
  const query = api.useQuery('get', '/api/marketplace/products/{slug}', {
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
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">{product.name}</h1>
              <p className="text-muted-foreground">{product.description}</p>
            </div>

            {product.productType === 'api' && product.endpoint ? (
              <Card>
                <CardHeader>
                  <CardTitle>{t('howToCall')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <p className="text-muted-foreground">{t('howToCallHint')}</p>
                  <JsonBlock value={`GET ${API_URL}${product.endpoint}`} />
                  <div className="space-y-1.5">
                    <p className="font-medium">{t('challenge')}</p>
                    <JsonBlock
                      value={{
                        x402Version: 1,
                        error: 'X-PAYMENT header is required',
                        accepts: [
                          {
                            scheme: 'exact',
                            network: product.network,
                            maxAmountRequired: product.price,
                            asset: product.currency,
                            payTo: product.payTo,
                            resource: product.endpoint,
                          },
                        ],
                      }}
                    />
                  </div>
                  {product.sample ? (
                    <div className="space-y-1.5">
                      <p className="font-medium">{t('sampleResponse')}</p>
                      <JsonBlock value={product.sample} />
                    </div>
                  ) : null}
                </CardContent>
              </Card>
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
                  <Link
                    href={`/merchants/${product.business.slug}`}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {product.business.name}
                  </Link>
                </Row>
                <Row label={t('businessId')}>
                  <Mono value={product.business.signetBusinessId} />
                </Row>
                <Row label={t('productId')}>
                  <Mono value={product.slug} full />
                </Row>
                <Row label={t('network')}>{product.network}</Row>
                <Row label={t('payTo')}>
                  <Mono value={product.payTo} />
                </Row>
              </dl>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </QueryState>
  )
}
