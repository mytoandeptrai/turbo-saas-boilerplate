import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Prisma } from '@workspace/database'

import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'

import type {
  NewTransaction,
  Page,
  ProductActivityRow,
  TransactionFilter,
  TransactionRepository,
  TransactionWithRelations,
} from '@/modules/ledger/application/ports/transaction.repository.port'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpTransaction } from '@workspace/database'

const TRANSACTION_INCLUDE = { business: true, product: true, costEntries: true } as const

@Injectable()
export class TransactionRepositoryImpl implements TransactionRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  findByIdempotencyKey(key: string): Promise<MpTransaction | null> {
    return this.txHost.tx.mpTransaction.findUnique({ where: { idempotencyKey: key } })
  }

  async record({ costs, ...data }: NewTransaction): Promise<MpTransaction> {
    try {
      return await this.txHost.tx.mpTransaction.create({
        data: { ...data, costEntries: { create: costs } },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DuplicateTransactionError()
      }
      throw error
    }
  }

  async list(filter: TransactionFilter): Promise<Page<TransactionWithRelations>> {
    const where: Prisma.MpTransactionWhereInput = {
      businessId: filter.businessId,
      payer: filter.payer,
      status: filter.status,
      kind: filter.kind,
    }
    const [items, total] = await Promise.all([
      this.txHost.tx.mpTransaction.findMany({
        where,
        include: TRANSACTION_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.txHost.tx.mpTransaction.count({ where }),
    ])
    return { items, total }
  }

  listSettled(filter: { businessId?: string; from?: Date }): Promise<TransactionWithRelations[]> {
    return this.txHost.tx.mpTransaction.findMany({
      where: {
        status: 'settled',
        businessId: filter.businessId,
        ...(filter.from ? { createdAt: { gte: filter.from } } : {}),
      },
      include: TRANSACTION_INCLUDE,
      orderBy: { createdAt: 'asc' },
    })
  }

  async countByStatus(filter: {
    businessId?: string
    from?: Date
  }): Promise<Record<string, number>> {
    const rows = await this.txHost.tx.mpTransaction.groupBy({
      by: ['status'],
      where: {
        businessId: filter.businessId,
        ...(filter.from ? { createdAt: { gte: filter.from } } : {}),
      },
      _count: { _all: true },
    })
    return Object.fromEntries(rows.map((row) => [row.status, row._count._all]))
  }

  async productActivity(productIds: string[], from: Date): Promise<ProductActivityRow[]> {
    if (productIds.length === 0) return []
    const rows = await this.txHost.tx.$queryRaw<
      {
        product_id: string
        calls: bigint
        volume: bigint | null
        buyers: bigint
        attempts: bigint
        last_call_at: Date | null
      }[]
    >`
      SELECT product_id,
             COUNT(*) FILTER (WHERE status = 'settled') AS calls,
             SUM(amount) FILTER (WHERE status = 'settled')::bigint AS volume,
             COUNT(DISTINCT payer) FILTER (WHERE status = 'settled') AS buyers,
             COUNT(*) AS attempts,
             MAX(created_at) FILTER (WHERE status = 'settled') AS last_call_at
      FROM mp_transactions
      WHERE product_id = ANY(${productIds}::uuid[]) AND created_at >= ${from}
      GROUP BY product_id`
    return rows.map((row) => ({
      productId: row.product_id,
      calls: Number(row.calls),
      volume: row.volume ?? 0n,
      buyers: Number(row.buyers),
      attempts: Number(row.attempts),
      lastCallAt: row.last_call_at,
    }))
  }

  async productDailyCalls(
    productIds: string[],
    from: Date,
  ): Promise<{ productId: string; day: string; calls: number }[]> {
    if (productIds.length === 0) return []
    const rows = await this.txHost.tx.$queryRaw<
      { product_id: string; day: string; calls: bigint }[]
    >`
      SELECT product_id,
             to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
             COUNT(*) AS calls
      FROM mp_transactions
      WHERE product_id = ANY(${productIds}::uuid[])
        AND status = 'settled'
        AND created_at >= ${from}
      GROUP BY product_id, day`
    return rows.map((row) => ({
      productId: row.product_id,
      day: row.day,
      calls: Number(row.calls),
    }))
  }

  async settledCounts(productIds: string[], from: Date): Promise<Map<string, number>> {
    const rows = await this.txHost.tx.mpTransaction.groupBy({
      by: ['productId'],
      where: { status: 'settled', productId: { in: productIds }, createdAt: { gte: from } },
      _count: { _all: true },
    })
    return new Map(rows.flatMap((row) => (row.productId ? [[row.productId, row._count._all]] : [])))
  }

  async marketActivity(
    from: Date,
  ): Promise<{ transactions: number; volume: bigint; buyers: number }> {
    const where = { status: 'settled', createdAt: { gte: from } }
    const [totals, buyers] = await Promise.all([
      this.txHost.tx.mpTransaction.aggregate({
        where,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      this.txHost.tx.mpTransaction.findMany({
        where,
        distinct: ['payer'],
        select: { payer: true },
      }),
    ])
    return {
      transactions: totals._count._all,
      volume: totals._sum.amount ?? 0n,
      buyers: buyers.length,
    }
  }

  listRecentCalls(filter: {
    productId?: string
    limit: number
  }): Promise<TransactionWithRelations[]> {
    return this.txHost.tx.mpTransaction.findMany({
      where: {
        status: 'settled',
        kind: { in: ['api_call', 'credit_call'] },
        productId: filter.productId,
        // Calls of hidden or suspended listings stay out of public feeds
        product: { status: 'active', business: { status: 'active' } },
      },
      include: TRANSACTION_INCLUDE,
      orderBy: { createdAt: 'desc' },
      take: filter.limit,
    })
  }
}
