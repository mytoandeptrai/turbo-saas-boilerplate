import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpCostEntry, MpTransaction } from '@workspace/database'
import { And, ILike, In, LessThan, MoreThanOrEqual, QueryFailedError } from 'typeorm'

import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'
import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'

import type {
  NewTransaction,
  Page,
  ProductActivityRow,
  TransactionFilter,
  TransactionRepository,
  TransactionWithRelations,
} from '@/modules/ledger/application/ports/transaction.repository.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { FindOptionsWhere } from 'typeorm'

const TRANSACTION_RELATIONS = { business: true, product: true, costEntries: true } as const

const createdBetween = (from?: Date, to?: Date): FindOptionsWhere<MpTransaction> | undefined => {
  if (from && to) return { createdAt: And(MoreThanOrEqual(from), LessThan(to)) }
  if (from) return { createdAt: MoreThanOrEqual(from) }
  if (to) return { createdAt: LessThan(to) }
  return undefined
}

const UNIQUE_VIOLATION = '23505'

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: unknown }).code === UNIQUE_VIOLATION

@Injectable()
export class TransactionRepositoryImpl implements TransactionRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #transactions() {
    return this.txHost.tx.getRepository(MpTransaction)
  }

  findByIdempotencyKey(key: string): Promise<MpTransaction | null> {
    return this.#transactions.findOneBy({ idempotencyKey: key })
  }

  findByBizTxId(bizTxId: string): Promise<MpTransaction | null> {
    return this.#transactions.findOneBy({ bizTxId })
  }

  async businessTotals(
    businessId: string,
    kind?: string,
  ): Promise<{ revenue: bigint; settled: number }> {
    const query = this.#transactions
      .createQueryBuilder('transaction')
      .select('COALESCE(SUM(transaction.amount), 0)', 'revenue')
      .addSelect('COUNT(*)::int', 'settled')
      .where('transaction.businessId = :businessId', { businessId })
      .andWhere("transaction.status = 'settled'")
    if (kind) query.andWhere('transaction.kind = :kind', { kind })
    const row = await query.getRawOne<{ revenue: string; settled: number }>()
    return { revenue: BigInt(row?.revenue ?? 0), settled: row?.settled ?? 0 }
  }

  async businessTotalsBySa(
    businessId: string,
    kind?: string,
  ): Promise<{ payTo: string; revenue: bigint; settled: number }[]> {
    const query = this.#transactions
      .createQueryBuilder('transaction')
      .select('transaction.payTo', 'payTo')
      .addSelect('COALESCE(SUM(transaction.amount), 0)', 'revenue')
      .addSelect('COUNT(*)::int', 'settled')
      .where('transaction.businessId = :businessId', { businessId })
      .andWhere("transaction.status = 'settled'")
      .groupBy('transaction.payTo')
      .orderBy('transaction.payTo', 'ASC')
    if (kind) query.andWhere('transaction.kind = :kind', { kind })
    const rows = await query.getRawMany<{ payTo: string; revenue: string; settled: number }>()
    return rows.map((row) => ({
      payTo: row.payTo,
      revenue: BigInt(row.revenue),
      settled: row.settled,
    }))
  }

  async record({ costs, productName, ...data }: NewTransaction): Promise<MpTransaction> {
    try {
      return await this.txHost.withTransaction(async () => {
        // Holds the product in place until commit. One removed meanwhile (a catalog
        // replacement) must not lose the entry: it is kept unlinked, under its name.
        const linked =
          data.productId === null ||
          (
            await this.txHost.tx.query<unknown[]>(
              `SELECT 1 FROM mp_products WHERE id = $1 FOR KEY SHARE`,
              [data.productId],
            )
          ).length > 0
        // Only a sale settled through Signet has a transfer to look for on chain
        const reconcileStatus =
          data.kind === 'api_call' && data.status === 'settled' && data.txHash ? 'pending' : null
        const row = { ...data, reconcileStatus }
        const transaction = await this.#transactions.save(
          this.#transactions.create(
            linked ? row : { ...row, productId: null, productName: productName ?? null },
          ),
        )
        if (costs.length > 0) {
          await this.txHost.tx
            .getRepository(MpCostEntry)
            .insert(costs.map((cost) => ({ ...cost, transactionId: transaction.id })))
        }
        return transaction
      })
    } catch (error) {
      if (isUniqueViolation(error)) throw new DuplicateTransactionError()
      throw error
    }
  }

  async list(filter: TransactionFilter): Promise<Page<TransactionWithRelations>> {
    const base: FindOptionsWhere<MpTransaction> = {
      businessId: filter.businessId,
      payer: filter.payer,
      // Addresses are hex, so the same wallet may arrive in another casing
      payTo: filter.payTo ? ILike(escapeLike(filter.payTo)) : undefined,
      status: filter.status,
      kind: filter.kind,
      ...createdBetween(filter.from, filter.to),
    }
    // In a payer-scoped list every row has that payer, so a search matching it keeps them all
    const matchesOwnPayer =
      filter.q !== undefined && filter.payer?.toLowerCase().includes(filter.q.toLowerCase())
    const like = filter.q && !matchesOwnPayer ? ILike(`%${escapeLike(filter.q)}%`) : undefined
    const [items, total] = await this.#transactions.findAndCount({
      where: like
        ? [
            ...(filter.payer === undefined ? [{ ...base, payer: like }] : []),
            { ...base, txHash: like },
            { ...base, product: { name: like } },
            { ...base, productName: like },
          ]
        : base,
      relations: TRANSACTION_RELATIONS,
      // The id breaks ties so pages never overlap
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize,
    })
    return { items, total }
  }

  listSettled(filter: { businessId?: string; from?: Date }): Promise<TransactionWithRelations[]> {
    return this.#transactions.find({
      where: {
        status: 'settled',
        businessId: filter.businessId,
        ...(filter.from ? { createdAt: MoreThanOrEqual(filter.from) } : {}),
      },
      relations: TRANSACTION_RELATIONS,
      order: { createdAt: 'ASC' },
    })
  }

  async countByStatus(filter: {
    businessId?: string
    from?: Date
  }): Promise<Record<string, number>> {
    const query = this.#transactions
      .createQueryBuilder('transaction')
      .select('transaction.status', 'status')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('transaction.status')
    if (filter.businessId !== undefined) {
      query.andWhere('transaction.businessId = :businessId', { businessId: filter.businessId })
    }
    if (filter.from) query.andWhere('transaction.createdAt >= :from', { from: filter.from })
    const rows = await query.getRawMany<{ status: string; count: number }>()
    return Object.fromEntries(rows.map((row) => [row.status, row.count]))
  }

  async productActivity(productIds: string[], from: Date): Promise<ProductActivityRow[]> {
    if (productIds.length === 0) return []
    const rows = await this.txHost.tx.query<
      {
        product_id: string
        calls: string
        volume: string | null
        buyers: string
        attempts: string
        last_call_at: Date | null
      }[]
    >(
      `
      SELECT product_id,
             COUNT(*) FILTER (WHERE status = 'settled') AS calls,
             SUM(amount) FILTER (WHERE status = 'settled')::bigint AS volume,
             COUNT(DISTINCT payer) FILTER (WHERE status = 'settled') AS buyers,
             COUNT(*) AS attempts,
             MAX(created_at) FILTER (WHERE status = 'settled') AS last_call_at
      FROM mp_transactions
      WHERE product_id = ANY($1::uuid[]) AND created_at >= $2
      GROUP BY product_id`,
      [productIds, from],
    )
    return rows.map((row) => ({
      productId: row.product_id,
      calls: Number(row.calls),
      volume: BigInt(row.volume ?? 0),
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
    const rows = await this.txHost.tx.query<{ product_id: string; day: string; calls: string }[]>(
      `
      SELECT product_id,
             to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
             COUNT(*) AS calls
      FROM mp_transactions
      WHERE product_id = ANY($1::uuid[])
        AND status = 'settled'
        AND created_at >= $2
      GROUP BY product_id, day`,
      [productIds, from],
    )
    return rows.map((row) => ({
      productId: row.product_id,
      day: row.day,
      calls: Number(row.calls),
    }))
  }

  async settledCounts(productIds: string[], from: Date): Promise<Map<string, number>> {
    if (productIds.length === 0) return new Map()
    const rows = await this.#transactions
      .createQueryBuilder('transaction')
      .select('transaction.productId', 'productId')
      .addSelect('COUNT(*)::int', 'count')
      .where("transaction.status = 'settled'")
      .andWhere('transaction.productId IN (:...productIds)', { productIds })
      .andWhere('transaction.createdAt >= :from', { from })
      .groupBy('transaction.productId')
      .getRawMany<{ productId: string; count: number }>()
    return new Map(rows.map((row) => [row.productId, row.count]))
  }

  async marketActivity(
    from: Date,
    kind?: string,
  ): Promise<{ transactions: number; volume: bigint; buyers: number }> {
    const query = this.#transactions
      .createQueryBuilder('transaction')
      .select('COUNT(*)::int', 'transactions')
      .addSelect('SUM(transaction.amount)::bigint', 'volume')
      .addSelect('COUNT(DISTINCT transaction.payer)::int', 'buyers')
      .where("transaction.status = 'settled'")
      .andWhere('transaction.createdAt >= :from', { from })
    if (kind) query.andWhere('transaction.kind = :kind', { kind })
    const totals = await query.getRawOne<{
      transactions: number
      volume: string | null
      buyers: number
    }>()
    return {
      transactions: totals?.transactions ?? 0,
      volume: BigInt(totals?.volume ?? 0),
      buyers: totals?.buyers ?? 0,
    }
  }

  listRecentCalls(filter: {
    productId?: string
    limit: number
  }): Promise<TransactionWithRelations[]> {
    return this.#transactions.find({
      where: {
        status: 'settled',
        kind: In(['api_call', 'credit_call']),
        productId: filter.productId,
        // Calls of hidden or suspended listings stay out of public feeds
        product: { status: 'active', business: { status: 'active' } },
      },
      relations: TRANSACTION_RELATIONS,
      order: { createdAt: 'DESC' },
      take: filter.limit,
    })
  }
}
