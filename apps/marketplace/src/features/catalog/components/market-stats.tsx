'use client'

import { useFormatter, useTranslations } from 'next-intl'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { useTimeAgo } from '@/hooks/use-time-ago'
import { $api } from '@/lib/api'
import { formatUsdc, shorten, toNumber } from '@/lib/format'

const REFRESH_MS = 15_000

/** Marketplace-wide figures for the last 30 days plus the latest settled calls */
const ONLY_DATA_APIS = !features.ecommerce && !features.credits

export function MarketStats() {
  const t = useTranslations('catalog')
  const format = useFormatter()
  const timeAgo = useTimeAgo()
  const stats = $api.useQuery('get', '/api/marketplace/stats', {}, { refetchInterval: REFRESH_MS })
  const activity = $api.useQuery(
    'get',
    '/api/marketplace/activity',
    { params: { query: { limit: 6 } } },
    { refetchInterval: REFRESH_MS },
  )
  const compact = (value: number) =>
    format.number(value, { notation: 'compact', maximumFractionDigits: 1 })
  const data = stats.data
  const figures = [
    {
      label: t('statTransactions'),
      value: data ? compact(data.transactions30d) : null,
    },
    {
      label: t('statVolume'),
      value: data ? `$${compact(toNumber(data.volume30d))}` : null,
    },
    { label: t('statBuyers'), value: data ? compact(data.buyers30d) : null },
    ...(features.multiMerchant
      ? [{ label: t('statSellers'), value: data ? compact(data.sellers) : null }]
      : []),
    { label: t('statApis'), value: data ? compact(data.apis) : null },
    ...(ONLY_DATA_APIS
      ? []
      : [{ label: t('statProducts'), value: data ? compact(data.products) : null }]),
  ]

  return (
    <section aria-label={t('marketActivity')} className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b px-4 py-2 text-xs text-muted-foreground">
        <span className="size-1.5 animate-pulse-dot rounded-full bg-signal" aria-hidden />
        <span className="font-mono tracking-wider uppercase">{t('last30Days')}</span>
      </div>
      <dl className="grid grid-cols-2 divide-x divide-y sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {figures.map((figure) => (
          <div key={figure.label} className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">{figure.label}</dt>
            <dd className="font-mono text-2xl font-semibold tabular-nums">{figure.value ?? '–'}</dd>
          </div>
        ))}
      </dl>
      {activity.data && activity.data.data.length > 0 ? (
        <div className="border-t">
          <h2 className="px-4 pt-3 font-mono text-xs tracking-wider text-muted-foreground uppercase">
            {t('latestCalls')}
          </h2>
          <ul className="grid gap-x-6 px-4 py-2 sm:grid-cols-2 lg:grid-cols-3">
            {activity.data.data.map((call) => (
              <li key={call.id} className="flex items-center gap-2 py-1 font-mono text-xs">
                <span className="text-signal">200</span>
                <Link
                  href={appPaths.products.detail.getHref(call.productSlug)}
                  className="truncate hover:text-primary hover:underline"
                >
                  /{call.productSlug}
                </Link>
                <span className="shrink-0 text-muted-foreground">{shorten(call.payer, 6, 4)}</span>
                <span className="ml-auto shrink-0 tabular-nums">
                  {call.kind === 'credit_call'
                    ? t('creditsPaid', { count: call.creditsUsed })
                    : formatUsdc(call.amount)}
                </span>
                <span className="w-28 shrink-0 text-right whitespace-nowrap text-muted-foreground">
                  {timeAgo(call.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
