import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common'

import { SA_TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/sa-transaction.repository.port'
import { toPageRequest } from '@/shared-kernel/application/pagination'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SIGNET_CLIENT } from '@/shared-kernel/application/ports/signet-client.port'
import { SIGNET_KEYRING } from '@/shared-kernel/application/ports/signet-keyring.port'

import type { SaTransactionRepository } from '@/modules/ledger/application/ports/sa-transaction.repository.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { SignetClient } from '@/shared-kernel/application/ports/signet-client.port'
import type {
  SignetKeyring,
  SignetSyncTarget,
} from '@/shared-kernel/application/ports/signet-keyring.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

/** A settled sale still without a transfer after this long is missing on chain */
export const MISSING_ONCHAIN_AFTER_MS = 30 * 60 * 1000
/** Stops a client that never ends its pagination */
const MAX_PAGES = 1000

/** The wallet as the business stores it, so a filter typed in another case still matches */
export function canonicalWallet(
  wallets: { address: string }[],
  address: string | undefined,
): string | undefined {
  if (!address) return undefined
  const wanted = address.trim().toLowerCase()
  return wallets.find((wallet) => wallet.address.toLowerCase() === wanted)?.address ?? address
}

/**
 * Reads the incoming transfers of every business that has a Signet key (connected
 * or not) and reconciles them with the sales the marketplace recorded.
 */
@Injectable()
export class SaSyncService {
  readonly #logger = new Logger(SaSyncService.name)
  /** The single worker: runs queue up behind each other, so Signet is read by one at a time */
  #worker: Promise<void> = Promise.resolve()
  /** The business the worker is reading from Signet right now */
  #reading: string | null = null
  /** The sweep that has not started yet, if any */
  #sweep: Promise<void> | null = null

  constructor(
    @Inject(SIGNET_CLIENT) private readonly signet: SignetClient,
    @Inject(SIGNET_KEYRING) private readonly keyring: SignetKeyring,
    @Inject(SA_TRANSACTION_REPOSITORY) private readonly transfers: SaTransactionRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
  ) {}

  /**
   * The periodic job: the businesses asked for first, then every business with a key.
   * A tick that finds the previous sweep still waiting or running joins it, so slow
   * sweeps do not pile up in front of the "Sync now" requests.
   */
  syncAll(): Promise<void> {
    this.#sweep ??= this.#enqueue(async () => {
      this.#sweep = null
      const requested = await this.#syncRequested()
      for (const target of await this.keyring.listSyncTargets()) {
        if (!requested.has(target.businessId)) await this.#sync(target)
      }
    })
    return this.#sweep
  }

  /** Serves the "Sync now" requests that are waiting */
  syncRequested(): Promise<void> {
    return this.#enqueue(async () => {
      await this.#syncRequested()
    })
  }

  /**
   * Queues a sync and answers at once: the worker does the reading. Asking again
   * while one is queued changes nothing, so a seller cannot flood Signet.
   */
  async syncNow(user: AuthUser, businessId: string) {
    await this.merchants.requireManagedBy(user, businessId)
    // A request made while this business is being read is a new one: that read may
    // already be past what the seller is waiting for
    if (!(await this.keyring.requestSync(businessId, this.#reading === businessId))) {
      throw new ConflictException('This business has no Signet API key to sync with')
    }
    const status = await this.#status(businessId)
    this.syncRequested().catch((error: unknown) => {
      this.#logger.error(`SA sync failed: ${error instanceof Error ? error.message : 'unknown'}`)
    })
    return status
  }

  async statusOf(user: AuthUser, businessId: string) {
    await this.merchants.requireManagedBy(user, businessId)
    return this.#status(businessId)
  }

  async listUnknownIncoming(
    user: AuthUser,
    businessId: string,
    query: { payTo?: string; page?: number; pageSize?: number },
  ) {
    const business = await this.merchants.requireManagedBy(user, businessId)
    const request = toPageRequest(query)
    const { items, total, amount } = await this.transfers.listUnknown({
      businessId,
      payTo: canonicalWallet(business.wallets, query.payTo),
      ...request,
    })
    return {
      object: 'list' as const,
      data: items.map((item) => ({
        id: item.id,
        status: 'unknown_incoming' as const,
        saAddress: item.saAddress,
        txHash: item.txHash,
        logIndex: item.logIndex,
        from: item.fromAddress,
        amount: item.amount.toString(),
        asset: item.asset,
        blockNumber: item.blockNumber.toString(),
        blockTimestamp: item.blockTimestamp,
      })),
      ...request,
      total,
      hasMore: request.page * request.pageSize < total,
      amount: amount.toString(),
    }
  }

  async #status(businessId: string) {
    return { businessId, ...(await this.keyring.syncStateOf(businessId)) }
  }

  /** One failing business does not stop the others: `#sync` reports instead of throwing */
  async #syncRequested(): Promise<Set<string>> {
    const targets = await this.keyring.listRequestedTargets()
    for (const target of targets) await this.#sync(target)
    return new Set(targets.map((target) => target.businessId))
  }

  #enqueue(job: () => Promise<void>): Promise<void> {
    const run = this.#worker.then(job)
    this.#worker = run.catch(() => undefined)
    return run
  }

  async #sync({ businessId, apiKey, cursor }: SignetSyncTarget): Promise<void> {
    const startedAt = new Date()
    this.#reading = businessId
    try {
      let since = cursor ?? undefined
      for (let page = 0; page < MAX_PAGES; page++) {
        const { items, nextCursor } = await this.signet.listSaTransactions(apiKey, since)
        await this.transfers.upsert(businessId, items)
        if (!nextCursor) break
        // Saved page by page, so a failure resumes here. The last page is read again
        // by the next run; the upsert makes that harmless.
        await this.keyring.saveCursor(businessId, nextCursor)
        since = nextCursor
      }
      await this.transfers.reconcile(businessId, new Date(Date.now() - MISSING_ONCHAIN_AFTER_MS))
      await this.keyring.finishSync(businessId, null, startedAt)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown error'
      this.#logger.warn(`SA sync of business ${businessId} failed: ${reason}`)
      await this.keyring.finishSync(businessId, reason, startedAt)
    } finally {
      this.#reading = null
    }
  }
}
