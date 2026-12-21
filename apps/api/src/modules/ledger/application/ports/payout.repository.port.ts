import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { MpPayout } from '@workspace/database'

export const PAYOUT_REPOSITORY = Symbol('PAYOUT_REPOSITORY')

/** Provider shares accrued from model C sales that no payout has swept yet */
export interface OutstandingShare {
  providerId: string
  amount: bigint
  entryCount: number
  periodStart: Date
  periodEnd: Date
}

export interface UnpaidShare {
  id: string
  amount: bigint
  createdAt: Date
}

export interface PayoutRepository {
  listOutstandingShares(providerId?: string): Promise<OutstandingShare[]>
  /** The provider's unpaid share entries, oldest first */
  findUnpaidShares(providerId: string): Promise<UnpaidShare[]>
  /** Sweeps exactly these entries into one payout; null when any of them was already paid */
  create(providerId: string, txHash: string, shares: UnpaidShare[]): Promise<MpPayout | null>
  /** Newest first */
  listPage(filter: { providerId?: string }, request: PageRequest): Promise<Page<MpPayout>>
}
