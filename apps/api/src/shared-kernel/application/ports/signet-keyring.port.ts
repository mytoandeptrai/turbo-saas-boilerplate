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
  /** A "Sync now" is waiting for the worker, or being served */
  syncing: boolean
  lastSyncedAt: Date | null
  /** Why the latest sync failed; null after a successful one */
  syncError: string | null
}

/** Stored Signet keys and the sync bookkeeping kept next to them */
export interface SignetKeyring {
  /** Every business with a key, connected or not, oldest first */
  listSyncTargets(): Promise<SignetSyncTarget[]>
  /** The businesses a seller asked to sync now, oldest request first */
  listRequestedTargets(): Promise<SignetSyncTarget[]>
  /**
   * Queues a sync; false when the business has no key. Repeated requests stay one and
   * keep their place, unless `renew` is set: the request then counts as made now.
   */
  requestSync(businessId: string, renew: boolean): Promise<boolean>
  saveCursor(businessId: string, cursor: string): Promise<void>
  /**
   * Stamps the sync time and clears the request it served; `error` is null when it
   * succeeded. A request made after `startedAt` stays queued: that sync may have read
   * Signet before it.
   */
  finishSync(businessId: string, error: string | null, startedAt: Date): Promise<void>
  syncStateOf(businessId: string): Promise<SignetSyncState>
}
