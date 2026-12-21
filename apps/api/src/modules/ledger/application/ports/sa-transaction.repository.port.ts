import type { Page } from '@/modules/ledger/application/ports/transaction.repository.port'
import type { SignetSaTransaction } from '@/shared-kernel/application/ports/signet-client.port'
import type { MpSaTransaction } from '@workspace/database'

export const SA_TRANSACTION_REPOSITORY = Symbol('SA_TRANSACTION_REPOSITORY')

export interface UnknownIncomingFilter {
  businessId: string
  payTo?: string
  page: number
  pageSize: number
}

export interface SaTransactionRepository {
  /** Keyed by (tx_hash, log_index): a transfer read twice is stored once */
  upsert(businessId: string, items: SignetSaTransaction[]): Promise<void>
  /**
   * Pairs chain transfers with settled sales by tx hash and receiving wallet, then
   * grades every settled sale: matched, pending, or missing_onchain once it is
   * older than `missingBefore` and still has no transfer.
   */
  reconcile(businessId: string, missingBefore: Date): Promise<void>
  /** Transfers no marketplace sale explains, newest first */
  listUnknown(filter: UnknownIncomingFilter): Promise<Page<MpSaTransaction> & { amount: bigint }>
}
