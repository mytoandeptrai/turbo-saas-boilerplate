export const SIGNET_KEYRING = Symbol('SIGNET_KEYRING')

/** A business whose stored Signet key can still read its SA transactions */
export interface SignetSyncTarget {
  businessId: string
  /** Decrypted; never leaves the process */
  apiKey: string
  cursor: string | null
}

export interface SignetSyncState {
  /** False when the business never had a key: there is nothing to sync */
  hasKey: boolean
  lastSyncedAt: Date | null
  /** Why the latest sync failed; null after a successful one */
  syncError: string | null
}

/** Stored Signet keys and the sync bookkeeping kept next to them */
export interface SignetKeyring {
  /** Every business with a key, connected or not, oldest first */
  listSyncTargets(): Promise<SignetSyncTarget[]>
  findSyncTarget(businessId: string): Promise<SignetSyncTarget | null>
  saveCursor(businessId: string, cursor: string): Promise<void>
  /** Stamps the sync time; `error` is null when it succeeded */
  finishSync(businessId: string, error: string | null): Promise<void>
  syncStateOf(businessId: string): Promise<SignetSyncState>
}
