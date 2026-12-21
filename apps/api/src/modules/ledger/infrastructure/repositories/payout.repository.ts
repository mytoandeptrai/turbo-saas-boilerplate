import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type {
  OutstandingShare,
  PayoutRepository,
  UnpaidShare,
} from '@/modules/ledger/application/ports/payout.repository.port'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpPayout } from '@workspace/database'

@Injectable()
export class PayoutRepositoryImpl implements PayoutRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  async listOutstandingShares(): Promise<OutstandingShare[]> {
    const groups = await this.txHost.tx.mpCostEntry.groupBy({
      by: ['providerId'],
      where: { kind: 'provider_share', payoutId: null, providerId: { not: null } },
      _sum: { amount: true },
      _count: { _all: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    })
    return groups.flatMap((group) => {
      if (!group.providerId || !group._min.createdAt || !group._max.createdAt) return []
      return [
        {
          providerId: group.providerId,
          amount: group._sum.amount ?? 0n,
          entryCount: group._count._all,
          periodStart: group._min.createdAt,
          periodEnd: group._max.createdAt,
        },
      ]
    })
  }

  findUnpaidShares(providerId: string): Promise<UnpaidShare[]> {
    return this.txHost.tx.mpCostEntry.findMany({
      where: { kind: 'provider_share', payoutId: null, providerId },
      select: { id: true, amount: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    })
  }

  create(providerId: string, txHash: string, shares: UnpaidShare[]): Promise<MpPayout | null> {
    const first = shares[0]
    const last = shares.at(-1)
    if (!first || !last) return Promise.resolve(null)
    const ids = shares.map((share) => share.id)
    return this.txHost.withTransaction(async () => {
      const tx = this.txHost.tx
      // Lock the entries; a concurrent payout that swept one of them first wins
      const unpaid = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM mp_cost_entries
        WHERE id = ANY(${ids}::uuid[]) AND payout_id IS NULL
        FOR UPDATE`
      if (unpaid.length !== ids.length) return null

      const payout = await tx.mpPayout.create({
        data: {
          providerId,
          periodStart: first.createdAt,
          periodEnd: last.createdAt,
          amount: shares.reduce((sum, share) => sum + share.amount, 0n),
          entryCount: shares.length,
          txHash,
        },
      })
      // Only the entries the transfer was sized for
      await tx.mpCostEntry.updateMany({
        where: { id: { in: ids } },
        data: { payoutId: payout.id },
      })
      return payout
    })
  }

  list(): Promise<MpPayout[]> {
    return this.txHost.tx.mpPayout.findMany({ orderBy: { createdAt: 'desc' } })
  }
}
