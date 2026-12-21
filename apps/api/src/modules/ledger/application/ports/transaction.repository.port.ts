import type { CostKind } from '@/modules/ledger/domain/accounting'
import type { MpBusiness, MpCostEntry, MpProduct, MpTransaction } from '@workspace/database'

export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY')

/**
 * Reporting read model: a ledger row with the seller and product it refers to,
 * projected through the foreign keys. The product is null once it was deleted.
 */
export type TransactionWithRelations = MpTransaction & {
  business: MpBusiness
  product: MpProduct | null
  costEntries: MpCostEntry[]
}

export interface Page<T> {
  items: T[]
  total: number
}

export interface NewTransaction {
  merchantId: string
  bizTxId: string
  idempotencyKey: string
  businessId: string
  productId: string | null
  productName?: string
  orderId: string | null
  kind: string
  source: string | null
  payer: string
  payTo: string
  amount: bigint
  creditsUsed: number
  revenue: bigint
  signetFee: bigint
  status: 'settled' | 'not_charged' | 'failed'
  cacheHit: boolean
  txHash: string | null
  failureReason: string | null
  costs: { kind: CostKind; amount: bigint; providerId: string | null }[]
}

export interface TransactionFilter {
  businessId?: string
  payer?: string
  /** Receiving wallet (SA) */
  payTo?: string
  status?: string
  kind?: string
  /** Case-insensitive match on the payer, the transaction hash or the product name */
  q?: string
  /** Inclusive lower bound on the creation time */
  from?: Date
  /** Exclusive upper bound on the creation time */
  to?: Date
  page: number
  pageSize: number
}

/** Settled activity of one product since a point in time */
export interface ProductActivityRow {
  productId: string
  calls: number
  volume: bigint
  buyers: number
  /** Attempts of any outcome, to derive a success rate */
  attempts: number
  lastCallAt: Date | null
}

export interface TransactionRepository {
  findByIdempotencyKey(key: string): Promise<MpTransaction | null>
  findByBizTxId(bizTxId: string): Promise<MpTransaction | null>
  /** All-time settled takings of a business */
  businessTotals(businessId: string, kind?: string): Promise<{ revenue: bigint; settled: number }>
  /** The same takings, split by receiving wallet */
  businessTotalsBySa(
    businessId: string,
    kind?: string,
  ): Promise<{ payTo: string; revenue: bigint; settled: number }[]>
  /**
   * Appends a transaction with its cost lines.
   * @throws DuplicateTransactionError
   */
  record(data: NewTransaction): Promise<MpTransaction>
  list(filter: TransactionFilter): Promise<Page<TransactionWithRelations>>
  /** Settled transactions with cost lines, oldest first, for reporting */
  listSettled(filter: { businessId?: string; from?: Date }): Promise<TransactionWithRelations[]>
  countByStatus(filter: { businessId?: string; from?: Date }): Promise<Record<string, number>>

  productActivity(productIds: string[], from: Date): Promise<ProductActivityRow[]>
  /** Settled calls per product and UTC day (YYYY-MM-DD) */
  productDailyCalls(
    productIds: string[],
    from: Date,
  ): Promise<{ productId: string; day: string; calls: number }[]>
  /** Settled payments per product */
  settledCounts(productIds: string[], from: Date): Promise<Map<string, number>>
  marketActivity(
    from: Date,
    kind?: string,
  ): Promise<{ transactions: number; volume: bigint; buyers: number }>
  /** Latest settled data calls of publicly visible products, newest first */
  listRecentCalls(filter: {
    productId?: string
    limit: number
  }): Promise<TransactionWithRelations[]>
}
