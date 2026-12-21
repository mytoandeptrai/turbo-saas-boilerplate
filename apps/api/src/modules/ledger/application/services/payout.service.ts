import { randomBytes } from 'node:crypto'

import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common'

import { PAYOUT_REPOSITORY } from '@/modules/ledger/application/ports/payout.repository.port'
import { toOffsetList, toOptionalPageRequest } from '@/shared-kernel/application/pagination'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import { SOURCING_PORT } from '@/shared-kernel/application/ports/sourcing.port'

import type { PayoutRepository } from '@/modules/ledger/application/ports/payout.repository.port'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type {
  ProviderSnapshot,
  SourcingPort,
} from '@/shared-kernel/application/ports/sourcing.port'
import type { MpPayout } from '@workspace/database'

const TREASURY = `0x${'7'.repeat(40)}`
const PAYOUT_NETWORK = 'base-sepolia'

const toPayoutView = (payout: MpPayout, provider: ProviderSnapshot) => ({
  id: payout.id,
  providerId: payout.providerId,
  providerName: provider.name,
  periodStart: payout.periodStart,
  periodEnd: payout.periodEnd,
  amount: payout.amount.toString(),
  entryCount: payout.entryCount,
  txHash: payout.txHash,
  createdAt: payout.createdAt,
})

/** Reconciliation: what is owed to providers of brokered (model C) data, and paying it out */
@Injectable()
export class PayoutService {
  constructor(
    @Inject(PAYOUT_REPOSITORY) private readonly payouts: PayoutRepository,
    @Inject(SOURCING_PORT) private readonly sourcing: SourcingPort,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
  ) {}

  /** Provider shares accrued from model C sales that are not paid out yet */
  async listOutstanding(providerId?: string) {
    const shares = await this.#outstanding(providerId)
    return shares.map(({ share, provider }) => ({
      providerId: provider.id,
      providerName: provider.name,
      payoutAddress: provider.payoutAddress,
      amount: share.amount.toString(),
      entryCount: share.entryCount,
      periodStart: share.periodStart,
      periodEnd: share.periodEnd,
    }))
  }

  /** Settles everything owed to one provider in a single transfer */
  async payProvider(providerId: string, expectedAmount?: string) {
    const [provider] = await this.sourcing.findProvidersByIds([providerId])
    const shares = provider ? await this.payouts.findUnpaidShares(providerId) : []
    if (!provider || shares.length === 0) {
      throw new ConflictException('Nothing is owed to this provider')
    }
    if (!provider.payoutAddress) {
      throw new BadRequestException('The provider has no payout address')
    }
    const amount = shares.reduce((sum, share) => sum + share.amount, 0n)
    if (expectedAmount !== undefined && BigInt(expectedAmount) !== amount) {
      throw new ConflictException('The amount owed to this provider has changed')
    }
    const settlement = await this.facilitator.transfer({
      from: TREASURY,
      to: provider.payoutAddress,
      value: amount,
      network: PAYOUT_NETWORK,
    })
    const payout = await this.payouts.create(
      providerId,
      settlement.txHash ?? `0x${randomBytes(32).toString('hex')}`,
      shares,
    )
    if (!payout) throw new ConflictException('Nothing is owed to this provider')
    return toPayoutView(payout, provider)
  }

  async listPayouts(query: { providerId?: string; page?: number; pageSize?: number } = {}) {
    const request = toOptionalPageRequest(query)
    const { items, total } = await this.payouts.listPage({ providerId: query.providerId }, request)
    const providers = await this.#providersOf(items.map((payout) => payout.providerId))
    const views = items.flatMap((payout) => {
      const provider = providers.get(payout.providerId)
      return provider ? [toPayoutView(payout, provider)] : []
    })
    return toOffsetList({ items: views, total }, request, (view) => view)
  }

  async #outstanding(providerId?: string) {
    const shares = await this.payouts.listOutstandingShares(providerId)
    const providers = await this.#providersOf(shares.map((share) => share.providerId))
    return shares.flatMap((share) => {
      const provider = providers.get(share.providerId)
      return provider ? [{ share, provider }] : []
    })
  }

  async #providersOf(ids: string[]): Promise<Map<string, ProviderSnapshot>> {
    const providers = await this.sourcing.findProvidersByIds(ids)
    return new Map(providers.map((provider) => [provider.id, provider]))
  }
}
