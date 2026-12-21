'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { QueryState } from '@/components/query-state'
import { StatCard } from '@/components/stat-card'
import { TablePageHeader } from '@/components/table-page-header'
import { TablePagination, getTotalPages } from '@/components/table-pagination'
import { TransactionsTable } from '@/components/transactions-table'
import { useClampPage } from '@/hooks/use-clamp-page'
import { useTopUp } from '@/hooks/use-top-up'
import { useUrlFilters } from '@/hooks/use-url-filters'
import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'

function Wallet() {
  const t = useTranslations('wallet')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const format = useFormatter()
  const { page, setPage } = useUrlFilters()
  const me = $api.useQuery('get', '/api/marketplace/me')
  const credits = $api.useQuery('get', '/api/marketplace/credits')
  const packages = $api.useQuery('get', '/api/marketplace/products', {
    params: { query: { productType: 'prepaid_package', pageSize: 20 } },
  })
  const transactions = $api.useQuery('get', '/api/marketplace/transactions', {
    params: { query: { page, pageSize: 10 } },
  })
  useClampPage(page, getTotalPages(transactions.data), setPage, transactions.data !== undefined)
  const topUp = useTopUp()
  const totalCredits = credits.data?.data.reduce((sum, account) => sum + account.balance, 0) ?? 0

  return (
    <>
      <TablePageHeader title={t('title')} description={t('description')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label={t('agentWallet')}
          value={me.data ? <CopyableText value={me.data.wallet} full /> : '—'}
          hint={t('agentWalletHint')}
        />
        <StatCard
          label={t('creditBalance')}
          value={format.number(totalCredits)}
          hint={t('creditBalanceHint')}
        />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('packages')}</h2>
        <QueryState query={packages} isEmpty={packages.data?.data.length === 0}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.data?.data.map((pack) => (
              <Card key={pack.id}>
                <CardHeader>
                  <CardTitle>{pack.name}</CardTitle>
                  <CardDescription>{pack.business.name}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xl font-semibold tabular-nums">
                      {formatUsdc(pack.price)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t('creditCount', { count: pack.credits ?? 0 })}
                    </div>
                  </div>
                  <Button
                    disabled={topUp.isPending}
                    onClick={() =>
                      setConfirm({
                        title: tf('buyCredits.title'),
                        description: tf('buyCredits.description', {
                          name: pack.name,
                          amount: formatUsdc(pack.price),
                        }),
                        confirmLabel: tf('buyCredits.confirm'),
                        onConfirm: (close) =>
                          topUp.mutate(
                            { body: { slug: pack.slug, expectedPrice: pack.price } },
                            {
                              onSuccess: (result) => {
                                close()
                                toast.success(t('toppedUp', { count: result.creditsAdded }))
                              },
                              onError: close,
                            },
                          ),
                      })
                    }
                  >
                    {t('buy')}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </QueryState>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('accounts')}</h2>
        <QueryState
          query={credits}
          isEmpty={credits.data?.data.length === 0}
          emptyLabel={t('noCredits')}
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {credits.data?.data.map((account) => (
              <Card key={account.id}>
                <CardHeader>
                  <CardTitle>{account.businessName}</CardTitle>
                  <CardDescription>{t('creditCount', { count: account.balance })}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="max-h-56 space-y-1 overflow-y-auto text-sm">
                    {account.ledger.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between gap-3">
                        <span className="text-xs text-muted-foreground">
                          {format.dateTime(new Date(entry.createdAt), {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                          {' · '}
                          {t(`ledger.${entry.kind}`)}
                        </span>
                        <span
                          className={
                            entry.amount > 0
                              ? 'text-emerald-600 tabular-nums'
                              : 'text-muted-foreground tabular-nums'
                          }
                        >
                          {entry.amount > 0 ? '+' : ''}
                          {entry.amount}
                        </span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </QueryState>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('payments')}</h2>
        <TransactionsTable
          showBusiness
          data={transactions.data?.data ?? []}
          isLoading={transactions.isLoading}
          emptyText={t('noPayments')}
        />
        <TablePagination
          page={page}
          totalPages={getTotalPages(transactions.data)}
          onPageChange={setPage}
        />
      </section>

      <ConfirmDialog action={confirm} pending={topUp.isPending} onClose={() => setConfirm(null)} />
    </>
  )
}

export function WalletPage() {
  return <Wallet />
}
