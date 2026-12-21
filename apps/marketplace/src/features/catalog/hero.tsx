'use client'

import { buttonVariants } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { ReceiptTextIcon, SearchIcon, WalletIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import Link from 'next/link'

import { ProductGrid } from '@/features/catalog/product-card'
import { api } from '@/lib/api'

const STEPS = [
  { key: 'Discover', icon: SearchIcon },
  { key: 'Pay', icon: WalletIcon },
  { key: 'Receive', icon: ReceiptTextIcon },
] as const

/** Landing section of the catalog: what the marketplace is, live counts and featured data APIs */
export function CatalogHero() {
  const t = useTranslations('catalog')
  const format = useFormatter()
  const products = api.useQuery('get', '/api/marketplace/products', {
    params: { query: { pageSize: 1 } },
  })
  const apis = api.useQuery('get', '/api/marketplace/products', {
    params: { query: { productType: 'api', pageSize: 4 } },
  })
  const merchants = api.useQuery('get', '/api/marketplace/businesses')
  const stats = [
    { label: t('statProducts'), value: products.data?.total },
    { label: t('statApis'), value: apis.data?.total },
    { label: t('statMerchants'), value: merchants.data?.data.length },
  ]

  return (
    <section className="space-y-6">
      <div className="grid gap-8 rounded-xl border bg-muted/40 p-6 sm:p-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-5">
          <h1 className="max-w-xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t('heroTitle')}
          </h1>
          <p className="max-w-xl text-muted-foreground">{t('heroSubtitle')}</p>
          <div className="flex flex-wrap gap-2">
            <Link href="/playground" className={buttonVariants({ size: 'lg' })}>
              {t('heroCta')}
            </Link>
            <Link href="/?type=api" className={buttonVariants({ size: 'lg', variant: 'outline' })}>
              {t('heroCtaSecondary')}
            </Link>
          </div>
          <dl className="flex flex-wrap gap-x-10 gap-y-3 pt-2">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dd className="text-2xl font-semibold tabular-nums">
                  {stat.value === undefined ? '–' : format.number(stat.value)}
                </dd>
                <dt className="text-sm text-muted-foreground">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <pre
          aria-hidden
          className="self-center overflow-x-auto rounded-lg border bg-background p-4 font-mono text-xs leading-relaxed"
        >
          <span className="text-muted-foreground">{'> '}</span>GET /gateway/whale-top{'\n'}
          <span className="text-amber-600 dark:text-amber-400">402 Payment Required</span>
          {'\n'}
          {'  accepts: exact 0.05 USDC | 5 credits\n\n'}
          <span className="text-muted-foreground">{'> '}</span>GET /gateway/whale-top{'\n'}
          {'  X-PAYMENT: <signed>\n'}
          <span className="text-emerald-600 dark:text-emerald-400">200 OK</span>
          {'\n'}
          {'  X-PAYMENT-RESPONSE: <receipt>'}
        </pre>
      </div>

      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex gap-3 rounded-lg border p-4">
            <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
            <div className="space-y-1">
              <div className="font-medium">{t(`step${key}`)}</div>
              <p className="text-sm text-muted-foreground">{t(`step${key}Hint`)}</p>
            </div>
          </li>
        ))}
      </ol>

      {apis.data && apis.data.data.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-tight">{t('featuredApis')}</h2>
            <Link
              href="/?type=api"
              className={cn(buttonVariants({ variant: 'link' }), 'h-auto p-0')}
            >
              {t('viewAllApis')}
            </Link>
          </div>
          <ProductGrid products={apis.data.data} />
        </div>
      ) : null}
    </section>
  )
}
