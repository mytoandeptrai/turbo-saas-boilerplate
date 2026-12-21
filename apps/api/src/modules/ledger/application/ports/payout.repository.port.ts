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

export interface PayoutRepository {
  listOutstandingShares(): Promise<OutstandingShare[]>
  /** Sweeps the provider's unpaid share entries created up to `until` into one payout */
  /** Sweeps only the `entryCount` oldest shares, the ones the transfer was sized for */
  create(
    providerId: string,
    txHash: string,
    until: Date,
    entryCount: number,
  ): Promise<MpPayout | null>
  list(): Promise<MpPayout[]>
}
