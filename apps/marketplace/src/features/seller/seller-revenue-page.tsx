'use client'

import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'
import { StatCard } from '@/components/stat-card'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { ConnectPrompt } from '@/features/seller/components/connect-prompt'
import { SaSyncPanel } from '@/features/seller/components/sa-sync-panel'
import { useSignet } from '@/features/seller/components/signet-provider'
import { UnknownIncomingTable } from '@/features/seller/components/unknown-incoming-table'
import { useClampPage } from '@/hooks/use-clamp-page'
import { oneOf, useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'
import { formatUsdc, shorten } from '@/lib/format'

const PAGE_SIZE = 20
const STATUSES = ['settled', 'not_charged', 'failed'] as const
type StatusFilter = 'all' | (typeof STATUSES)[number]

/** Payments received by the connected business, with its total revenue */
export function SellerRevenuePage() {
  const t = useTranslations('seller.revenue')
  const tn = useTranslations('seller.nav')
  const ts = useTranslations('status')
  const tc = useTranslations('common')
  const { business } = useSignet()
  const businessId = business?.id ?? ''
  const { params, q, page, search, setSearch, setPage, update } = useUrlFilters()
  const status: StatusFilter = oneOf(STATUSES, params.get('status')) ?? 'all'
  const wallets = business?.wallets.map((wallet) => wallet.address) ?? []
  const payTo = oneOf(wallets, params.get('payTo'))

  const revenue = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/revenue',
    { params: { path: { businessId } } },
    { enabled: business !== null },
  )
  const { data, isLoading } = $api.useQuery(
    'get',
    '/api/marketplace/seller/businesses/{businessId}/transactions',
    {
      params: {
        path: { businessId },
        query: {
          page,
          pageSize: PAGE_SIZE,
          ...(q ? { q } : {}),
          ...(status === 'all' ? {} : { status }),
          ...(payTo ? { payTo } : {}),
        },
      },
    },
    { enabled: business !== null },
  )

  const transactions = data?.data ?? []
  const total = data?.total ?? 0
  const totalPages = Math.ceil(total / PAGE_SIZE)
  useClampPage(page, totalPages, setPage, data !== undefined)
  const statusItems: { label: string; value: StatusFilter }[] = [
    { label: t('allStatuses'), value: 'all' },
    ...STATUSES.map((value) => ({ label: ts(value), value })),
  ]

  const walletItems = [
    { label: t('allWallets'), value: 'all' },
    ...wallets.map((value) => ({ label: shorten(value), value })),
  ]
  const bySa = new Map(revenue.data?.bySa.map((row) => [row.payTo.toLowerCase(), row]))

  if (!business) return <ConnectPrompt />

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={t('business')}
          value={<span className="text-xl">{business.name}</span>}
          hint={business.signetBusinessId}
        />
        <StatCard
          label={t('total')}
          value={revenue.data ? formatUsdc(revenue.data.revenue) : '—'}
          hint={t('totalHint')}
        />
        <StatCard
          label={t('settled')}
          value={revenue.data ? revenue.data.settled.toLocaleString() : '—'}
          hint={t('settledHint')}
        />
      </div>

      <SaSyncPanel businessId={business.id} />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">{t('bySa')}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((address) => {
            const row = bySa.get(address.toLowerCase())
            return (
              <div key={address} className="rounded-lg border px-4 py-3">
                <CopyableText value={address} />
                <div className="mt-1 text-lg font-semibold tabular-nums">
                  {revenue.data ? formatUsdc(row?.revenue ?? '0') : '—'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('saSettled', { count: row?.settled ?? 0 })}
                </p>
              </div>
            )
          })}
        </div>
      </section>

      <TablePageHeader
        title={tn('transactions')}
        description={total > 0 ? tc('totalRecords', { count: total }) : undefined}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Input
              type="search"
              aria-label={t('search')}
              placeholder={t('search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="w-[260px]"
            />
            <Select
              items={walletItems}
              value={payTo ?? 'all'}
              onValueChange={(value) =>
                update({
                  payTo: value && value !== 'all' ? String(value) : undefined,
                })
              }
            >
              <SelectTrigger className="w-[170px]" aria-label={t('wallet')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {walletItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              items={statusItems}
              value={status}
              onValueChange={(value) =>
                update({
                  status: value && value !== 'all' ? String(value) : undefined,
                })
              }
            >
              <SelectTrigger className="w-[160px]" aria-label={t('status')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {statusItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      <TransactionsTable
        data={transactions}
        isLoading={isLoading}
        emptyText={q || status !== 'all' || payTo ? tc('empty') : t('empty')}
        showKind={false}
        reconciliation
      />

      <TablePagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <UnknownIncomingTable businessId={business.id} payTo={payTo} />
    </div>
  )
}
