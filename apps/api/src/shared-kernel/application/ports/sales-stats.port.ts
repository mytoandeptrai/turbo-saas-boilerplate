export const SALES_STATS_PORT = Symbol('SALES_STATS_PORT')

/** Settled activity of one product since a point in time */
export interface ProductActivity {
  productId: string
  calls: number
  volume: bigint
  buyers: number
  /** Attempts of any outcome, to derive a success rate */
  attempts: number
  lastCallAt: Date | null
}

export interface MarketActivity {
  transactions: number
  volume: bigint
  buyers: number
}

export interface RecentCall {
  id: string
  kind: string
  productSlug: string
  productName: string
  payer: string
  amount: bigint
  creditsUsed: number
  cacheHit: boolean
  txHash: string | null
  createdAt: Date
}

/** Usage figures the ledger derives from settled transactions, for the catalog */
export interface SalesStatsPort {
  productActivity(productIds: string[], from: Date): Promise<ProductActivity[]>
  /** Settled calls per product and UTC day (YYYY-MM-DD) */
  productDailyCalls(
    productIds: string[],
    from: Date,
  ): Promise<{ productId: string; day: string; calls: number }[]>
  /** Settled payments per product, to rank by popularity */
  settledCounts(productIds: string[], from: Date): Promise<Map<string, number>>
  marketActivity(from: Date, kind?: string): Promise<MarketActivity>
  /** Latest settled data calls of publicly visible products, newest first */
  listRecentCalls(filter: { productId?: string; limit: number }): Promise<RecentCall[]>
}
