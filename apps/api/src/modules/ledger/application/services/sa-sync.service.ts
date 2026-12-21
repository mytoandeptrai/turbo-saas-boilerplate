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
  /** One sync per business at a time; a second caller waits for the running one */
  readonly #running = new Map<string, Promise<void>>()

  constructor(
    @Inject(SIGNET_CLIENT) private readonly signet: SignetClient,
    @Inject(SIGNET_KEYRING) private readonly keyring: SignetKeyring,
    @Inject(SA_TRANSACTION_REPOSITORY) private readonly transfers: SaTransactionRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
  ) {}

  /** The periodic job: one failing business does not stop the others */
  async syncAll(): Promise<void> {
    for (const target of await this.keyring.listSyncTargets()) await this.#run(target)
  }

  async syncNow(user: AuthUser, businessId: string) {
    await this.merchants.requireManagedBy(user, businessId)
    const target = await this.keyring.findSyncTarget(businessId)
    if (target) {
      await this.#run(target)
      return this.#status(businessId)
    }
    // A stored key that cannot be read is reported as the sync error, not as a missing key
    const status = await this.#status(businessId)
    if (status.hasKey) return status
    throw new ConflictException('This business has no Signet API key to sync with')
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

  #run(target: SignetSyncTarget): Promise<void> {
    const running = this.#running.get(target.businessId)
    if (running) return running
    const run = this.#sync(target).finally(() => this.#running.delete(target.businessId))
    this.#running.set(target.businessId, run)
    return run
  }

  async #sync({ businessId, apiKey, cursor }: SignetSyncTarget): Promise<void> {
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
      await this.keyring.finishSync(businessId, null)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Unknown error'
      this.#logger.warn(`SA sync of business ${businessId} failed: ${reason}`)
      await this.keyring.finishSync(businessId, reason)
    }
  }
}
