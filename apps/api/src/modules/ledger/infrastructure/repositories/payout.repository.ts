import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Prisma } from '@workspace/database'

import type {
  OutstandingShare,
  PayoutRepository,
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

  create(
    providerId: string,
    txHash: string,
    until: Date,
    entryCount: number,
  ): Promise<MpPayout | null> {
    // `until` is truncated to milliseconds while rows keep microseconds
    const cutoff = new Date(until.getTime() + 1)
    return this.txHost.withTransaction(
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      async () => {
        const tx = this.txHost.tx
        const entries = await tx.mpCostEntry.findMany({
          where: {
            kind: 'provider_share',
            payoutId: null,
            providerId,
            createdAt: { lt: cutoff },
          },
          select: { id: true, amount: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
          // A share recorded after the transfer was sized waits for the next payout
          take: entryCount,
        })
        const first = entries[0]
        const last = entries.at(-1)
        if (!first || !last) return null

        const payout = await tx.mpPayout.create({
          data: {
            providerId,
            periodStart: first.createdAt,
            periodEnd: last.createdAt,
            amount: entries.reduce((sum, entry) => sum + entry.amount, 0n),
            entryCount: entries.length,
            txHash,
          },
        })
        // Serializable isolation guarantees an entry is swept into one payout only
        await tx.mpCostEntry.updateMany({
          where: { id: { in: entries.map((entry) => entry.id) }, payoutId: null },
          data: { payoutId: payout.id },
        })
        return payout
      },
    )
  }

  list(): Promise<MpPayout[]> {
    return this.txHost.tx.mpPayout.findMany({ orderBy: { createdAt: 'desc' } })
  }
}
