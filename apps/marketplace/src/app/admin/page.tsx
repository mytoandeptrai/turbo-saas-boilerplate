'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'

import { TrendChart } from '@/components/trend-chart'
import { QueryState, SourceBadge, StatCard } from '@/components/ui-kit'
import { api } from '@/lib/api'
import { formatBps, formatUsdc, toNumber } from '@/lib/format'

const RANGES = [7, 30, 90] as const

export default function AdminReportPage() {
  const t = useTranslations('admin.report')
  const format = useFormatter()
  const [days, setDays] = useState<(typeof RANGES)[number]>(30)
  const query = api.useQuery('get', '/api/marketplace/admin/report', {
    params: { query: { days } },
  })
  const report = query.data

  return (
    <div className="space-y-6">
      <div role="group" aria-label={t('range')} className="flex gap-2">
        {RANGES.map((range) => (
          <Button
            key={range}
            size="sm"
            variant={range === days ? 'default' : 'outline'}
            aria-pressed={range === days}
            onClick={() => setDays(range)}
          >
            {t('days', { days: range })}
          </Button>
        ))}
      </div>
      <QueryState query={query}>
        {report ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label={t('gmv')}
                value={formatUsdc(report.summary.gmv)}
                hint={t('gmvHint')}
              />
              <StatCard
                label={t('revenue')}
                value={formatUsdc(report.summary.revenue)}
                hint={t('revenueHint')}
              />
              <StatCard
                label={t('netProfit')}
                value={formatUsdc(report.summary.netProfit)}
                hint={t('margin', { margin: formatBps(report.summary.marginBps) })}
              />
              <StatCard
                label={t('transactions')}
                value={format.number(report.transactionCount)}
                hint={t('notCharged', { count: report.notChargedCount })}
              />
              <StatCard
                label={t('cogs')}
                value={formatUsdc(report.summary.cogs)}
                hint={t('cogsHint')}
              />
              <StatCard
                label={t('providerShare')}
                value={formatUsdc(report.summary.providerShare)}
                hint={t('providerShareHint')}
              />
              <StatCard
                label={t('signetFees')}
                value={formatUsdc(report.summary.signetFees)}
                hint={t('signetFeesHint')}
              />
              <StatCard
                label={t('cacheHitRate')}
                value={formatBps(report.cacheHitRateBps)}
                hint={t('cacheHitRateHint')}
              />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>{t('trend')}</CardTitle>
              </CardHeader>
              <CardContent>
                <TrendChart
                  data={report.daily.map((day) => ({
                    date: day.date,
                    gmv: toNumber(day.gmv),
                    revenue: toNumber(day.revenue),
                    netProfit: toNumber(day.netProfit),
                  }))}
                  series={{ gmv: t('gmv'), revenue: t('revenue'), netProfit: t('netProfit') }}
                />
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>{t('bySource')}</CardTitle>
                  <CardDescription>{t('bySourceHint')}</CardDescription>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('model')}</TableHead>
                        <TableHead className="text-right">{t('calls')}</TableHead>
                        <TableHead className="text-right">{t('gmv')}</TableHead>
                        <TableHead className="text-right">{t('revenue')}</TableHead>
                        <TableHead className="text-right">{t('costs')}</TableHead>
                        <TableHead className="text-right">{t('marginShort')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.bySource.map((row) => (
                        <TableRow key={row.source}>
                          <TableCell>
                            <SourceBadge source={row.source} />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {format.number(row.calls)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatUsdc(row.gmv)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatUsdc(row.revenue)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatUsdc(BigInt(row.cogs) + BigInt(row.providerShare))}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatBps(row.marginBps)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>{t('byMerchant')}</CardTitle>
                  <CardDescription>{t('byMerchantHint')}</CardDescription>
                </CardHeader>
                <CardContent className="max-h-96 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('merchant')}</TableHead>
                        <TableHead className="text-right">{t('transactions')}</TableHead>
                        <TableHead className="text-right">{t('gmv')}</TableHead>
                        <TableHead className="text-right">{t('revenue')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.byBusiness.map((row) => (
                        <TableRow key={row.businessId}>
                          <TableCell>
                            <span className="mr-2">{row.name}</span>
                            {row.isCompany ? <Badge>{t('operator')}</Badge> : null}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {format.number(row.transactions)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatUsdc(row.gmv)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatUsdc(row.revenue)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </>
        ) : null}
      </QueryState>
    </div>
  )
}
