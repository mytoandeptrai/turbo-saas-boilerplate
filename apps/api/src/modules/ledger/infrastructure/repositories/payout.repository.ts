import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpCostEntry, MpPayout } from '@workspace/database'
import { In, IsNull } from 'typeorm'

import type {
  OutstandingShare,
  PayoutRepository,
  UnpaidShare,
} from '@/modules/ledger/application/ports/payout.repository.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

@Injectable()
export class PayoutRepositoryImpl implements PayoutRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #entries() {
    return this.txHost.tx.getRepository(MpCostEntry)
  }

  get #payouts() {
    return this.txHost.tx.getRepository(MpPayout)
  }

  async listOutstandingShares(): Promise<OutstandingShare[]> {
    const groups = await this.#entries
      .createQueryBuilder('entry')
      .select('entry.providerId', 'providerId')
      .addSelect('SUM(entry.amount)::bigint', 'amount')
      .addSelect('COUNT(*)::int', 'entryCount')
      .addSelect('MIN(entry.createdAt)', 'periodStart')
      .addSelect('MAX(entry.createdAt)', 'periodEnd')
      .where("entry.kind = 'provider_share'")
      .andWhere('entry.payoutId IS NULL')
      .andWhere('entry.providerId IS NOT NULL')
      .groupBy('entry.providerId')
      .getRawMany<{
        providerId: string
        amount: string | null
        entryCount: number
        periodStart: Date
        periodEnd: Date
      }>()
    return groups.map((group) => ({
      providerId: group.providerId,
      amount: BigInt(group.amount ?? 0),
      entryCount: group.entryCount,
      periodStart: group.periodStart,
      periodEnd: group.periodEnd,
    }))
  }

  findUnpaidShares(providerId: string): Promise<UnpaidShare[]> {
    return this.#entries.find({
      where: { kind: 'provider_share', payoutId: IsNull(), providerId },
      select: { id: true, amount: true, createdAt: true },
      order: { createdAt: 'ASC' },
    })
  }

  create(providerId: string, txHash: string, shares: UnpaidShare[]): Promise<MpPayout | null> {
    const first = shares[0]
    const last = shares.at(-1)
    if (!first || !last) return Promise.resolve(null)
    const ids = shares.map((share) => share.id)
    return this.txHost.withTransaction(async () => {
      // Lock the entries; a concurrent payout that swept one of them first wins
      const unpaid = await this.#entries.find({
        where: { id: In(ids), payoutId: IsNull() },
        select: { id: true },
        lock: { mode: 'pessimistic_write' },
      })
      if (unpaid.length !== ids.length) return null

      const payout = await this.#payouts.save(
        this.#payouts.create({
          providerId,
          periodStart: first.createdAt,
          periodEnd: last.createdAt,
          amount: shares.reduce((sum, share) => sum + share.amount, 0n),
          entryCount: shares.length,
          txHash,
        }),
      )
      // Only the entries the transfer was sized for
      await this.#entries.update({ id: In(ids) }, { payoutId: payout.id })
      return payout
    })
  }

  list(): Promise<MpPayout[]> {
    return this.#payouts.find({ order: { createdAt: 'DESC' } })
  }
}
