import { Inject, Injectable } from '@nestjs/common'

import { TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/transaction.repository.port'
import { summarize } from '@/modules/ledger/domain/accounting'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'

import type {
  TransactionRepository,
  TransactionWithRelations,
} from '@/modules/ledger/application/ports/transaction.repository.port'
import type { CostKind, LedgerRow, ProfitSummary } from '@/modules/ledger/domain/accounting'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'
import type { MpCostEntry } from '@workspace/database'

const DAY_MS = 24 * 60 * 60 * 1000

const toRow = (transaction: TransactionWithRelations): LedgerRow => ({
  amount: transaction.amount,
  revenue: transaction.revenue,
  signetFee: transaction.signetFee,
  isCompany: transaction.business.isCompany,
  costs: transaction.costEntries.map((entry: MpCostEntry) => ({
    kind: entry.kind as CostKind,
    amount: entry.amount,
  })),
})

const toSummaryView = (summary: ProfitSummary) => ({
  gmv: summary.gmv.toString(),
  revenue: summary.revenue.toString(),
  cogs: summary.cogs.toString(),
  providerShare: summary.providerShare.toString(),
  signetFees: summary.signetFees.toString(),
  netProfit: summary.netProfit.toString(),
  marginBps: summary.marginBps,
})

function groupBy<T>(items: T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = keyOf(item)
    const group = groups.get(key)
    if (group) group.push(item)
    else groups.set(key, [item])
  }
  return groups
}

const dayOf = (date: Date) => date.toISOString().slice(0, 10)

function lastDays(days: number): string[] {
  const today = Date.now()
  return Array.from({ length: days }, (_, index) =>
    dayOf(new Date(today - (days - 1 - index) * DAY_MS)),
  )
}

@Injectable()
export class ReportService {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly repository: TransactionRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
  ) {}

  /** Marketplace-wide P&L for the operator */
  async platformReport(days: number) {
    const from = new Date(Date.now() - days * DAY_MS)
    const [transactions, counts] = await Promise.all([
      this.repository.listSettled({ from }),
      this.repository.countByStatus({ from }),
    ])

    const bySource = groupBy(
      transactions.filter((transaction) => transaction.source && transaction.business.isCompany),
      (transaction) => transaction.source ?? '',
    )
    const byBusiness = groupBy(transactions, (transaction) => transaction.businessId)
    const byDay = groupBy(transactions, (transaction) => dayOf(transaction.createdAt))
    const dataCalls = transactions.filter((transaction) => transaction.kind.endsWith('_call'))

    return {
      days,
      summary: toSummaryView(summarize(transactions.map(toRow))),
      transactionCount: transactions.length,
      notChargedCount: (counts['not_charged'] ?? 0) + (counts['failed'] ?? 0),
      cacheHitRateBps:
        dataCalls.length > 0
          ? Math.round(
              (dataCalls.filter((transaction) => transaction.cacheHit).length * 10_000) /
                dataCalls.length,
            )
          : 0,
      bySource: ['A', 'B', 'C'].map((source) => {
        const rows = bySource.get(source) ?? []
        return Object.assign(
          { source, calls: rows.length },
          toSummaryView(summarize(rows.map(toRow))),
        )
      }),
      byBusiness: [...byBusiness.values()]
        .map((rows) => {
          const summary = summarize(rows.map(toRow))
          return {
            sortKey: summary.gmv,
            view: {
              businessId: rows[0]!.businessId,
              name: rows[0]!.business.name,
              isCompany: rows[0]!.business.isCompany,
              transactions: rows.length,
              gmv: summary.gmv.toString(),
              revenue: summary.revenue.toString(),
            },
          }
        })
        .toSorted((a, b) => (b.sortKey > a.sortKey ? 1 : b.sortKey < a.sortKey ? -1 : 0))
        .map((row) => row.view),
      daily: lastDays(days).map((date) => {
        const summary = summarize((byDay.get(date) ?? []).map(toRow))
        return {
          date,
          gmv: summary.gmv.toString(),
          revenue: summary.revenue.toString(),
          netProfit: summary.netProfit.toString(),
        }
      }),
    }
  }

  /** What one merchant earned: GMV minus Signet and platform fees */
  async businessSummary(user: AuthUser, businessId: string, days = 30) {
    const { isCompany } = await this.merchants.requireManagedBy(user, businessId)
    const from = new Date(Date.now() - days * DAY_MS)
    const transactions = await this.repository.listSettled({ businessId, from })

    let gmv = 0n
    let signetFees = 0n
    let platformFees = 0n
    let creditsUsed = 0
    for (const transaction of transactions) {
      gmv += transaction.amount
      signetFees += transaction.signetFee
      if (!isCompany) platformFees += transaction.revenue
      creditsUsed += transaction.creditsUsed
    }

    const byDay = groupBy(transactions, (transaction) => dayOf(transaction.createdAt))
    const byProduct = groupBy(
      transactions.filter((transaction) => transaction.product),
      (transaction) => transaction.productId ?? '',
    )

    return {
      days,
      gmv: gmv.toString(),
      signetFees: signetFees.toString(),
      platformFees: platformFees.toString(),
      net: (gmv - signetFees - platformFees).toString(),
      transactionCount: transactions.length,
      creditsUsed,
      daily: lastDays(days).map((date) => ({
        date,
        gmv: (byDay.get(date) ?? []).reduce((sum, row) => sum + row.amount, 0n).toString(),
        transactions: byDay.get(date)?.length ?? 0,
      })),
      topProducts: [...byProduct.values()]
        .map((rows) => ({
          slug: rows[0]!.product!.slug,
          name: rows[0]!.product!.name,
          transactions: rows.length,
          gmv: rows.reduce((sum, row) => sum + row.amount, 0n).toString(),
        }))
        .toSorted((a, b) => b.transactions - a.transactions)
        .slice(0, 5),
    }
  }
}
