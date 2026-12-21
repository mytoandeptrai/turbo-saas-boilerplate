'use client'

import { buttonVariants } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { ArrowRightIcon, ReceiptTextIcon, SearchIcon, WalletIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { AgentTerminal } from '@/features/catalog/components/agent-terminal'
import { CatalogTable } from '@/features/catalog/components/catalog-table'
import { CopyBox } from '@/features/catalog/components/copy-box'
import { MarketStats } from '@/features/catalog/components/market-stats'
import { $api } from '@/lib/api'

const STEPS = [
  { key: 'Discover', icon: SearchIcon },
  { key: 'Pay', icon: WalletIcon },
  { key: 'Receive', icon: ReceiptTextIcon },
] as const

const noop = () => () => {}

/** Site origin once mounted; empty during server rendering */
function useOrigin() {
  return useSyncExternalStore(
    noop,
    () => globalThis.location.origin,
    () => '',
  )
}

/** Landing section of the catalog: the pitch, a replayed agent run, live figures and the busiest APIs */
export function CatalogHero() {
  const t = useTranslations('catalog')
  const origin = useOrigin()
  const top = $api.useQuery('get', '/api/marketplace/products', {
    params: { query: { productType: 'api', sort: 'popular', pageSize: 5 } },
  })

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-xl border bg-card">
        <div className="pointer-events-none absolute inset-0 bg-grid" aria-hidden />
        <div className="relative grid gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_26rem]">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 font-mono text-xs text-muted-foreground">
              <span className="size-1.5 animate-pulse-dot rounded-full bg-signal" aria-hidden />
              {t('heroEyebrow')}
            </p>
            <h1 className="max-w-xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {t('heroTitle')}
            </h1>
            <p className="max-w-xl text-muted-foreground">{t('heroSubtitle')}</p>
            <div className="flex flex-wrap gap-2">
              <Link href={appPaths.playground.href} className={buttonVariants({ size: 'lg' })}>
                {t('heroCta')}
                <ArrowRightIcon />
              </Link>
              <Link
                href={appPaths.home.getHref({ type: 'api', sort: 'popular', view: 'table' })}
                className={buttonVariants({ size: 'lg', variant: 'outline' })}
              >
                {t('heroCtaSecondary')}
              </Link>
            </div>
            <div className="max-w-xl space-y-1.5 pt-2">
              <p className="text-xs text-muted-foreground">{t('agentPromptLabel')}</p>
              <CopyBox value={t('agentPrompt', { url: `${origin}/llms.txt` })} />
            </div>
          </div>
          {top.data && top.data.data.length > 0 ? (
            <AgentTerminal products={top.data.data.slice(0, 3)} />
          ) : null}
        </div>
      </div>

      <MarketStats />

      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ key, icon: Icon }) => (
          <li key={key} className="flex gap-3 rounded-lg border bg-card p-4">
            <Icon className="mt-0.5 size-5 shrink-0 text-signal" aria-hidden />
            <div className="space-y-1">
              <div className="font-medium">{t(`step${key}`)}</div>
              <p className="text-sm text-muted-foreground">
                {key === 'Pay' && !features.credits ? t('stepPayHintUsdc') : t(`step${key}Hint`)}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {top.data && top.data.data.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t('topApis')}</h2>
              <p className="text-sm text-muted-foreground">{t('topApisHint')}</p>
            </div>
            <Link
              href={appPaths.home.getHref({ type: 'api', sort: 'popular', view: 'table' })}
              className={cn(buttonVariants({ variant: 'link' }), 'h-auto p-0')}
            >
              {t('viewAllApis')}
            </Link>
          </div>
          <CatalogTable data={top.data.data} ranked />
        </div>
      ) : null}
    </section>
  )
}
