import { Inject, Injectable } from '@nestjs/common'

import { FeatureFlags } from '@/app/features/feature-flags.service'
import { SETTINGS_REPOSITORY } from '@/modules/ledger/application/ports/settings.repository.port'
import { TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/transaction.repository.port'
import { canonicalWallet } from '@/modules/ledger/application/services/sa-sync.service'
import { accountCreditCall, accountSale } from '@/modules/ledger/domain/accounting'
import { toPageRequest } from '@/shared-kernel/application/pagination'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'

import type { SettingsRepository } from '@/modules/ledger/application/ports/settings.repository.port'
import type {
  TransactionFilter,
  TransactionRepository,
  TransactionWithRelations,
} from '@/modules/ledger/application/ports/transaction.repository.port'
import type { DataSource, FeeSettings } from '@/modules/ledger/domain/accounting'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type {
  LedgerPort,
  RecordedTransaction,
  SettledSale,
  UnpaidAttempt,
} from '@/shared-kernel/application/ports/ledger.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'
import type { MpTransaction } from '@workspace/database'

const toTransactionView = (transaction: TransactionWithRelations) => ({
  id: transaction.id,
  bizTxId: transaction.bizTxId,
  kind: transaction.kind,
  source: transaction.source,
  payer: transaction.payer,
  payTo: transaction.payTo,
  amount: transaction.amount.toString(),
  creditsUsed: transaction.creditsUsed,
  revenue: transaction.revenue.toString(),
  signetFee: transaction.signetFee.toString(),
  status: transaction.status,
  cacheHit: transaction.cacheHit,
  txHash: transaction.txHash,
  reconcileStatus: transaction.reconcileStatus,
  failureReason: transaction.failureReason,
  businessName: transaction.business.name,
  productName: transaction.product?.name ?? transaction.productName,
  productSlug: transaction.product?.slug ?? null,
  costs: transaction.costEntries.map((entry) => ({
    kind: entry.kind,
    amount: entry.amount.toString(),
  })),
  createdAt: transaction.createdAt,
})

const toRecorded = (transaction: MpTransaction): RecordedTransaction => ({
  bizTxId: transaction.bizTxId,
  idempotencyKey: transaction.idempotencyKey,
  productId: transaction.productId,
  kind: transaction.kind,
  status: transaction.status,
  payer: transaction.payer,
  amount: transaction.amount,
  creditsUsed: transaction.creditsUsed,
  txHash: transaction.txHash,
  cacheHit: transaction.cacheHit,
})

/**
 * The marketplace's book of record: every settlement attempt, with the
 * revenue, Signet fee and cost lines recognised for it.
 */
export interface TransactionListQuery {
  status?: string
  kind?: string
  /** Receiving wallet (SA) */
  payTo?: string
  q?: string
  /** Inclusive, ISO 8601 */
  from?: string
  /** Exclusive, ISO 8601 */
  to?: string
  page?: number
  pageSize?: number
}

const toFilter = (query: TransactionListQuery): TransactionFilter => ({
  status: query.status,
  kind: query.kind,
  payTo: query.payTo,
  q: query.q?.trim() || undefined,
  from: query.from ? new Date(query.from) : undefined,
  to: query.to ? new Date(query.to) : undefined,
  ...toPageRequest(query),
})

@Injectable()
export class LedgerService implements LedgerPort {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(SETTINGS_REPOSITORY) private readonly settings: SettingsRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    private readonly features: FeatureFlags,
  ) {}

  /** While goods and credits are switched off, a business only shows its data calls */
  #onlyDataCalls(): boolean {
    return !this.features.isEnabled('ecommerce') && !this.features.isEnabled('credits')
  }

  // ----- LEDGER_PORT -----

  async findByIdempotencyKey(key: string): Promise<RecordedTransaction | null> {
    const transaction = await this.transactions.findByIdempotencyKey(key)
    return transaction ? toRecorded(transaction) : null
  }

  async findByBizTxId(bizTxId: string): Promise<RecordedTransaction | null> {
    const transaction = await this.transactions.findByBizTxId(bizTxId)
    return transaction ? toRecorded(transaction) : null
  }

  async recordSale(sale: SettledSale): Promise<RecordedTransaction> {
    const paidWithCredits = sale.creditsUsed > 0
    const input = {
      isCompany: sale.soldByOperator,
      source: sale.source as DataSource | null,
      unitCost: sale.sourcing?.unitCost ?? 0n,
      providerShareBps: sale.sourcing?.providerShareBps ?? null,
      cacheHit: sale.cacheHit,
    }
    const fees = await this.settings.get()
    const accounting = paidWithCredits
      ? accountCreditCall({ ...input, listPrice: sale.price }, fees)
      : accountSale({ ...input, amount: sale.price }, fees)

    const transaction = await this.transactions.record({
      merchantId: await this.#merchantOf(sale.businessId),
      bizTxId: sale.bizTxId,
      idempotencyKey: sale.idempotencyKey,
      businessId: sale.businessId,
      productId: sale.productId,
      productName: sale.productName,
      orderId: sale.orderId,
      kind: sale.kind,
      source: sale.source,
      payer: sale.payer,
      payTo: sale.payTo,
      // A credit call moves no money: the cash was recognised at top-up
      amount: paidWithCredits ? 0n : sale.price,
      creditsUsed: sale.creditsUsed,
      revenue: accounting.revenue,
      signetFee: accounting.signetFee,
      status: 'settled',
      cacheHit: sale.cacheHit,
      txHash: sale.txHash,
      failureReason: null,
      costs: accounting.costs.map((cost) => ({
        kind: cost.kind,
        amount: cost.amount,
        providerId: cost.kind === 'provider_share' ? (sale.sourcing?.providerId ?? null) : null,
      })),
    })
    return toRecorded(transaction)
  }

  /** Audit rows for unpaid attempts are best effort and must not mask the real error */
  async recordAttempt(attempt: UnpaidAttempt): Promise<void> {
    try {
      await this.transactions.record({
        ...attempt,
        merchantId: await this.#merchantOf(attempt.businessId),
        orderId: null,
        amount: 0n,
        creditsUsed: 0,
        revenue: 0n,
        signetFee: 0n,
        cacheHit: false,
        txHash: null,
        costs: [],
      })
    } catch (error) {
      if (!(error instanceof DuplicateTransactionError)) throw error
    }
  }

  /** Every transaction carries the tenant of its business */
  async #merchantOf(businessId: string): Promise<string> {
    const business = await this.merchants.findById(businessId)
    if (!business) throw new Error(`Business ${businessId} not found`)
    return business.merchantId
  }

  // ----- Queries -----

  listPaidBy(user: AuthUser, query: TransactionListQuery = {}) {
    return this.#list({ ...toFilter(query), payer: this.facilitator.walletOf(user.id) })
  }

  async listOfBusiness(user: AuthUser, businessId: string, query: TransactionListQuery = {}) {
    const business = await this.merchants.requireManagedBy(user, businessId)
    const filter = toFilter(query)
    if (this.#onlyDataCalls()) filter.kind = 'api_call'
    return this.#list({
      ...filter,
      businessId,
      payTo: canonicalWallet(business.wallets, query.payTo),
    })
  }

  /** What the business has earned so far: the sum of its settled payments */
  async revenueOfBusiness(user: AuthUser, businessId: string) {
    await this.merchants.requireManagedBy(user, businessId)
    const kind = this.#onlyDataCalls() ? 'api_call' : undefined
    const [{ revenue, settled }, bySa] = await Promise.all([
      this.transactions.businessTotals(businessId, kind),
      this.transactions.businessTotalsBySa(businessId, kind),
    ])
    return {
      businessId,
      currency: 'USDC',
      revenue: revenue.toString(),
      settled,
      bySa: bySa.map((row) => ({
        payTo: row.payTo,
        revenue: row.revenue.toString(),
        settled: row.settled,
      })),
    }
  }

  listAll(query: TransactionListQuery & { businessId?: string } = {}) {
    return this.#list({ ...toFilter(query), businessId: query.businessId })
  }

  getSettings(): Promise<FeeSettings> {
    return this.settings.get()
  }

  updateSettings(patch: Partial<FeeSettings>): Promise<FeeSettings> {
    return this.settings.update(patch)
  }

  async #list(filter: TransactionFilter) {
    const { items, total } = await this.transactions.list(filter)
    return {
      object: 'list' as const,
      data: items.map(toTransactionView),
      page: filter.page,
      pageSize: filter.pageSize,
      total,
      hasMore: filter.page * filter.pageSize < total,
    }
  }
}
