export const LEDGER_PORT = Symbol('LEDGER_PORT')

export class DuplicateTransactionError extends Error {
  constructor() {
    super('Transaction already recorded')
  }
}

export type SaleKind = 'api_call' | 'credit_call' | 'credit_topup' | 'order'

interface TransactionParties {
  bizTxId: string
  idempotencyKey: string
  businessId: string
  productId: string | null
  /** Kept on the entry when the product is removed while the sale is being recorded */
  productName?: string
  kind: SaleKind
  /** Data source model of the product: A | B | C */
  source: string | null
  payer: string
  payTo: string
}

/** A settled sale; the ledger derives revenue, fees and cost lines from it */
export interface SettledSale extends TransactionParties {
  orderId: string | null
  /** Sold by the marketplace operator's own business */
  soldByOperator: boolean
  /** List price in base units */
  price: bigint
  /** Credits spent instead of money; 0 for a cash sale */
  creditsUsed: number
  cacheHit: boolean
  txHash: string | null
  /** Sourcing cost of a data call */
  sourcing?: {
    unitCost: bigint
    providerId: string | null
    providerShareBps: number | null
  }
}

/** An attempt that delivered nothing and moved no money */
export interface UnpaidAttempt extends TransactionParties {
  status: 'not_charged' | 'failed'
  failureReason: string
}

export interface RecordedTransaction {
  bizTxId: string
  idempotencyKey: string
  productId: string | null
  kind: string
  status: string
  payer: string
  amount: bigint
  creditsUsed: number
  txHash: string | null
  cacheHit: boolean
}

export interface LedgerPort {
  findByIdempotencyKey(key: string): Promise<RecordedTransaction | null>
  /** Looks a payment up by its own reference, whatever idempotency key carried it */
  findByBizTxId(bizTxId: string): Promise<RecordedTransaction | null>
  /** @throws DuplicateTransactionError when the payment was already recorded */
  recordSale(sale: SettledSale): Promise<RecordedTransaction>
  /** Best-effort audit row; a repeated attempt is ignored */
  recordAttempt(attempt: UnpaidAttempt): Promise<void>
}
