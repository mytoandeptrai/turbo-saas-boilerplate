'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { useFormatter, useTranslations } from 'next-intl'

import { QueryState } from '@/components/query-state'
import { StatCard } from '@/components/stat-card'
import { TrendChart } from '@/components/trend-chart'
import { useSeller } from '@/features/seller/components/seller-provider'
import { $api } from '@/lib/api'
import { formatUsdc, toNumber } from '@/lib/format'

export function SellerOverviewPage() {
  const t = useTranslations('seller.overview')
  const format = useFormatter()
  const { business } = useSeller()
  const query = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/summary', {
    params: { path: { businessId: business.id }, query: { days: 30 } },
  })
  const summary = query.data

  return (
    <QueryState query={query}>
      {summary ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={t('gmv')}
              value={formatUsdc(summary.gmv)}
              hint={t('lastDays', { days: summary.days })}
            />
            <StatCard
              label={t('net')}
              value={formatUsdc(summary.net)}
              hint={t('netHint', {
                signet: formatUsdc(summary.signetFees),
                platform: formatUsdc(summary.platformFees),
              })}
            />
            <StatCard label={t('transactions')} value={format.number(summary.transactionCount)} />
            <StatCard
              label={t('creditsUsed')}
              value={format.number(summary.creditsUsed)}
              hint={t('creditsUsedHint')}
            />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <Card>
              <CardHeader>
                <CardTitle>{t('dailyGmv')}</CardTitle>
              </CardHeader>
              <CardContent>
                <TrendChart
                  data={summary.daily.map((day) => ({ date: day.date, gmv: toNumber(day.gmv) }))}
                  series={{ gmv: t('gmv') }}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t('topProducts')}</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.topProducts.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('noSales')}</p>
                ) : (
                  <ul className="space-y-3 text-sm">
                    {summary.topProducts.map((product) => (
                      <li key={product.slug} className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{product.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {t('sales', { count: product.transactions })}
                          </div>
                        </div>
                        <span className="tabular-nums">{formatUsdc(product.gmv)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}
    </QueryState>
  )
}
