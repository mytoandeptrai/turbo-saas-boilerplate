import { Injectable } from '@nestjs/common'
import { Prisma } from '@workspace/database'

import { PrismaService } from '@/app/database/prisma.service'
import {
  DuplicateTransactionError,
  InsufficientCreditsError,
  InvalidOrderStateError,
  OutOfStockError,
} from '@/modules/marketplace/domain/errors'

import type {
  BusinessWithCount,
  CreditAccountWithDetails,
  DatasetWithProvider,
  MarketplaceRepository,
  NewBusiness,
  NewOrder,
  NewProduct,
  NewTransaction,
  OrderItem,
  OutstandingShare,
  Page,
  PayoutWithProvider,
  MarketActivity,
  ProductActivity,
  ProductFilter,
  ProductPatch,
  ProductWithRelations,
  TransactionFilter,
  TransactionWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type {
  MpBusiness,
  MpDataset,
  MpOrder,
  MpProvider,
  MpSettings,
  MpTransaction,
} from '@workspace/database'

const PRODUCT_INCLUDE = {
  business: true,
  apiSource: { include: { provider: true, dataset: true } },
} as const

const POPULARITY_WINDOW_MS = 30 * 24 * 60 * 60 * 1000

const TRANSACTION_INCLUDE = { business: true, product: true, costEntries: true } as const

type BusinessRow = MpBusiness & { _count: { products: number } }

const withCount = ({ _count, ...business }: BusinessRow): BusinessWithCount => ({
  ...business,
  productCount: _count.products,
})

@Injectable()
export class MarketplaceRepositoryImpl implements MarketplaceRepository {
  constructor(private readonly prisma: PrismaService) {}

  getSettings(): Promise<MpSettings> {
    return this.prisma.mpSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    })
  }

  updateSettings(
    data: Partial<Pick<MpSettings, 'platformFeeBps' | 'signetFeeBps' | 'commissionBps'>>,
  ): Promise<MpSettings> {
    return this.prisma.mpSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...data },
      update: data,
    })
  }

  async listBusinesses(filter: {
    ownerId?: string
    status?: string
    q?: string
  }): Promise<BusinessWithCount[]> {
    const rows = await this.prisma.mpBusiness.findMany({
      where: {
        ownerId: filter.ownerId,
        status: filter.status,
        ...(filter.q ? { name: { contains: filter.q, mode: 'insensitive' } } : {}),
      },
      include: { _count: { select: { products: true } } },
      orderBy: [{ isCompany: 'desc' }, { name: 'asc' }],
    })
    return rows.map(withCount)
  }

  findBusiness(id: string): Promise<MpBusiness | null> {
    return this.prisma.mpBusiness.findUnique({ where: { id } })
  }

  async findBusinessBySlug(slug: string): Promise<BusinessWithCount | null> {
    const row = await this.prisma.mpBusiness.findUnique({
      where: { slug },
      include: { _count: { select: { products: true } } },
    })
    return row ? withCount(row) : null
  }

  createBusiness(data: NewBusiness): Promise<MpBusiness> {
    return this.prisma.mpBusiness.create({ data })
  }

  updateBusiness(
    id: string,
    data: Partial<Pick<MpBusiness, 'name' | 'description' | 'category' | 'status'>> & {
      smartAccounts?: Record<string, string>
    },
  ): Promise<MpBusiness> {
    return this.prisma.mpBusiness.update({ where: { id }, data })
  }

  async listProducts(filter: ProductFilter): Promise<Page<ProductWithRelations>> {
    const where: Prisma.MpProductWhereInput = {
      productType: filter.productType,
      category: filter.category,
      source: filter.source,
      businessId: filter.businessId,
      ...(filter.publicOnly ? { status: 'active' } : {}),
      business: {
        ...(filter.businessSlug ? { slug: filter.businessSlug } : {}),
        ...(filter.publicOnly ? { status: 'active' } : {}),
      },
      ...(filter.q
        ? {
            OR: [
              { name: { contains: filter.q, mode: 'insensitive' } },
              { description: { contains: filter.q, mode: 'insensitive' } },
              { slug: { contains: filter.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    }
    const skip = (filter.page - 1) * filter.pageSize
    if (filter.sort === 'popular') return this.#listByPopularity(where, skip, filter.pageSize)

    const orderBy: Prisma.MpProductOrderByWithRelationInput[] =
      filter.sort === 'price_asc' || filter.sort === 'price_desc'
        ? [{ price: filter.sort === 'price_asc' ? 'asc' : 'desc' }, { slug: 'asc' }]
        : [{ createdAt: 'desc' }, { slug: 'asc' }]
    const [items, total] = await Promise.all([
      this.prisma.mpProduct.findMany({
        where,
        include: PRODUCT_INCLUDE,
        orderBy,
        skip,
        take: filter.pageSize,
      }),
      this.prisma.mpProduct.count({ where }),
    ])
    return { items, total }
  }

  /** Orders the matching products by settled payments in the last 30 days, busiest first */
  async #listByPopularity(
    where: Prisma.MpProductWhereInput,
    skip: number,
    take: number,
  ): Promise<Page<ProductWithRelations>> {
    const matches = await this.prisma.mpProduct.findMany({
      where,
      select: { id: true, slug: true },
      orderBy: { slug: 'asc' },
    })
    const counts = await this.prisma.mpTransaction.groupBy({
      by: ['productId'],
      where: {
        status: 'settled',
        productId: { in: matches.map((match) => match.id) },
        createdAt: { gte: new Date(Date.now() - POPULARITY_WINDOW_MS) },
      },
      _count: { _all: true },
    })
    const callsOf = new Map(counts.map((row) => [row.productId, row._count._all]))
    const ids = matches
      .toSorted((a, b) => (callsOf.get(b.id) ?? 0) - (callsOf.get(a.id) ?? 0))
      .slice(skip, skip + take)
      .map((match) => match.id)
    const rows = await this.prisma.mpProduct.findMany({
      where: { id: { in: ids } },
      include: PRODUCT_INCLUDE,
    })
    const byId = new Map(rows.map((row) => [row.id, row]))
    return { items: ids.flatMap((id) => byId.get(id) ?? []), total: matches.length }
  }

  async listCategories(): Promise<{ category: string; count: number }[]> {
    const rows = await this.prisma.mpProduct.groupBy({
      by: ['category'],
      where: { status: 'active', business: { status: 'active' } },
      _count: { _all: true },
      orderBy: { category: 'asc' },
    })
    return rows.map((row) => ({ category: row.category, count: row._count._all }))
  }

  findProductBySlug(slug: string): Promise<ProductWithRelations | null> {
    return this.prisma.mpProduct.findUnique({ where: { slug }, include: PRODUCT_INCLUDE })
  }

  findProductById(id: string): Promise<ProductWithRelations | null> {
    return this.prisma.mpProduct.findUnique({ where: { id }, include: PRODUCT_INCLUDE })
  }

  findProductsBySlugs(slugs: string[]): Promise<ProductWithRelations[]> {
    return this.prisma.mpProduct.findMany({
      where: { slug: { in: slugs } },
      include: PRODUCT_INCLUDE,
    })
  }

  createProduct({ apiSource, sample, ...data }: NewProduct): Promise<ProductWithRelations> {
    return this.prisma.mpProduct.create({
      data: {
        ...data,
        sample:
          sample === null || sample === undefined ? undefined : (sample as Prisma.InputJsonValue),
        apiSource: apiSource ? { create: apiSource } : undefined,
      },
      include: PRODUCT_INCLUDE,
    })
  }

  updateProduct(id: string, { apiSource, ...patch }: ProductPatch): Promise<ProductWithRelations> {
    return this.prisma.mpProduct.update({
      where: { id },
      data: { ...patch, apiSource: apiSource ? { update: apiSource } : undefined },
      include: PRODUCT_INCLUDE,
    })
  }

  async deleteProduct(id: string): Promise<void> {
    await this.prisma.mpProduct.deleteMany({ where: { id } })
  }

  listProviders(): Promise<MpProvider[]> {
    return this.prisma.mpProvider.findMany({ orderBy: { name: 'asc' } })
  }

  findProviderByName(name: string): Promise<MpProvider | null> {
    return this.prisma.mpProvider.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    })
  }

  createProvider(
    data: Pick<MpProvider, 'name' | 'contractRef' | 'shareBps' | 'payoutAddress'>,
  ): Promise<MpProvider> {
    return this.prisma.mpProvider.create({ data })
  }

  async updateProvider(
    id: string,
    data: Partial<Pick<MpProvider, 'contractRef' | 'shareBps' | 'payoutAddress' | 'status'>>,
  ): Promise<MpProvider | null> {
    const { count } = await this.prisma.mpProvider.updateMany({ where: { id }, data })
    return count ? this.prisma.mpProvider.findUnique({ where: { id } }) : null
  }

  listDatasets(): Promise<DatasetWithProvider[]> {
    return this.prisma.mpDataset.findMany({
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  findDatasetByProvider(providerId: string): Promise<MpDataset | null> {
    return this.prisma.mpDataset.findFirst({
      where: { providerId, rightsStatus: 'approved' },
      orderBy: { createdAt: 'desc' },
    })
  }

  createDataset(
    data: Pick<MpDataset, 'providerId' | 'name' | 'acquisitionCost' | 'rights' | 'storageRef'>,
  ): Promise<DatasetWithProvider> {
    return this.prisma.mpDataset.create({ data, include: { provider: true } })
  }

  async updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null> {
    const { count } = await this.prisma.mpDataset.updateMany({
      where: { id },
      data: { rightsStatus },
    })
    return count
      ? this.prisma.mpDataset.findUnique({ where: { id }, include: { provider: true } })
      : null
  }

  findTransactionByIdempotencyKey(key: string): Promise<MpTransaction | null> {
    return this.prisma.mpTransaction.findUnique({ where: { idempotencyKey: key } })
  }

  async recordTransaction({
    costs,
    creditDelta,
    payOrder,
    ...data
  }: NewTransaction): Promise<MpTransaction> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        if (creditDelta) {
          await this.#moveCredits(tx, data, creditDelta)
        }
        if (payOrder && data.orderId) {
          await this.#payOrder(tx, data.orderId, data.txHash)
        }
        return tx.mpTransaction.create({
          data: { ...data, costEntries: { create: costs } },
        })
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new DuplicateTransactionError()
      }
      throw error
    }
  }

  async #moveCredits(
    tx: Prisma.TransactionClient,
    data: Pick<NewTransaction, 'businessId' | 'payer' | 'bizTxId'>,
    delta: number,
  ): Promise<void> {
    const key = { businessId: data.businessId, payer: data.payer }
    let accountId: string
    if (delta > 0) {
      const account = await tx.mpCreditAccount.upsert({
        where: { businessId_payer: key },
        create: { ...key, balance: delta },
        update: { balance: { increment: delta } },
      })
      accountId = account.id
    } else {
      // Guarded decrement: concurrent calls cannot overdraw the balance
      const { count } = await tx.mpCreditAccount.updateMany({
        where: { ...key, balance: { gte: -delta } },
        data: { balance: { increment: delta } },
      })
      if (count === 0) throw new InsufficientCreditsError()
      const account = await tx.mpCreditAccount.findUniqueOrThrow({
        where: { businessId_payer: key },
      })
      accountId = account.id
    }
    await tx.mpCreditLedger.create({
      data: {
        accountId,
        kind: delta > 0 ? 'deposit' : 'settle',
        amount: delta,
        reference: data.bizTxId,
      },
    })
  }

  async #payOrder(tx: Prisma.TransactionClient, orderId: string, txHash: string | null) {
    const { count } = await tx.mpOrder.updateMany({
      where: { id: orderId, status: 'payment_pending' },
      data: { status: 'paid_tobeshipped', txHash },
    })
    if (count === 0) throw new InvalidOrderStateError()

    const order = await tx.mpOrder.findUniqueOrThrow({ where: { id: orderId } })
    for (const item of order.items as unknown as OrderItem[]) {
      const updated = await tx.mpProduct.updateMany({
        where: {
          id: item.productId,
          OR: [{ stock: null }, { stock: { gte: item.quantity } }],
        },
        data: { stock: { decrement: item.quantity } },
      })
      if (updated.count === 0) throw new OutOfStockError(item.name)
    }
  }

  async listTransactions(filter: TransactionFilter): Promise<Page<TransactionWithRelations>> {
    const where: Prisma.MpTransactionWhereInput = {
      businessId: filter.businessId,
      payer: filter.payer,
      status: filter.status,
      kind: filter.kind,
    }
    const [items, total] = await Promise.all([
      this.prisma.mpTransaction.findMany({
        where,
        include: TRANSACTION_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: (filter.page - 1) * filter.pageSize,
        take: filter.pageSize,
      }),
      this.prisma.mpTransaction.count({ where }),
    ])
    return { items, total }
  }

  listSettled(filter: { businessId?: string; from?: Date }): Promise<TransactionWithRelations[]> {
    return this.prisma.mpTransaction.findMany({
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
    const rows = await this.prisma.mpTransaction.groupBy({
      by: ['status'],
      where: {
        businessId: filter.businessId,
        ...(filter.from ? { createdAt: { gte: filter.from } } : {}),
      },
      _count: { _all: true },
    })
    return Object.fromEntries(rows.map((row) => [row.status, row._count._all]))
  }

  async productActivity(productIds: string[], from: Date): Promise<ProductActivity[]> {
    if (productIds.length === 0) return []
    const rows = await this.prisma.$queryRaw<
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
    const rows = await this.prisma.$queryRaw<{ product_id: string; day: string; calls: bigint }[]>`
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

  async marketActivity(from: Date): Promise<MarketActivity> {
    const where = { status: 'settled', createdAt: { gte: from } }
    const [totals, buyers] = await Promise.all([
      this.prisma.mpTransaction.aggregate({
        where,
        _count: { _all: true },
        _sum: { amount: true },
      }),
      this.prisma.mpTransaction.findMany({ where, distinct: ['payer'], select: { payer: true } }),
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
    return this.prisma.mpTransaction.findMany({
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

  createOrders(orders: NewOrder[]): Promise<MpOrder[]> {
    return this.prisma.$transaction(
      orders.map((order) =>
        this.prisma.mpOrder.create({
          data: { ...order, items: order.items as unknown as Prisma.InputJsonValue },
        }),
      ),
    )
  }

  findOrder(id: string): Promise<(MpOrder & { business: MpBusiness }) | null> {
    return this.prisma.mpOrder.findUnique({ where: { id }, include: { business: true } })
  }

  listOrders(filter: {
    businessId?: string
    payer?: string
  }): Promise<(MpOrder & { business: MpBusiness })[]> {
    return this.prisma.mpOrder.findMany({
      where: { businessId: filter.businessId, payer: filter.payer },
      include: { business: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async transitionOrder(id: string, from: string, to: string): Promise<MpOrder | null> {
    const { count } = await this.prisma.mpOrder.updateMany({
      where: { id, status: from },
      data: { status: to },
    })
    return count ? this.prisma.mpOrder.findUnique({ where: { id } }) : null
  }

  listCreditAccounts(payer: string): Promise<CreditAccountWithDetails[]> {
    return this.prisma.mpCreditAccount.findMany({
      where: { payer },
      include: { business: true, ledger: { orderBy: { createdAt: 'desc' }, take: 20 } },
      orderBy: { updatedAt: 'desc' },
    })
  }

  async getCreditBalance(businessId: string, payer: string): Promise<number> {
    const account = await this.prisma.mpCreditAccount.findUnique({
      where: { businessId_payer: { businessId, payer } },
    })
    return account?.balance ?? 0
  }

  async listOutstandingShares(): Promise<OutstandingShare[]> {
    const groups = await this.prisma.mpCostEntry.groupBy({
      by: ['providerId'],
      where: { kind: 'provider_share', payoutId: null, providerId: { not: null } },
      _sum: { amount: true },
      _count: { _all: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    })
    const providers = await this.prisma.mpProvider.findMany({
      where: { id: { in: groups.map((group) => group.providerId).filter((id) => id !== null) } },
    })
    const byId = new Map(providers.map((provider) => [provider.id, provider]))

    return groups.flatMap((group) => {
      const provider = group.providerId ? byId.get(group.providerId) : undefined
      if (!provider || !group._min.createdAt || !group._max.createdAt) return []
      return [
        {
          provider,
          amount: group._sum.amount ?? 0n,
          entryCount: group._count._all,
          periodStart: group._min.createdAt,
          periodEnd: group._max.createdAt,
        },
      ]
    })
  }

  createPayout(
    providerId: string,
    txHash: string,
    until: Date,
  ): Promise<PayoutWithProvider | null> {
    return this.prisma.$transaction(
      async (tx) => {
        const entries = await tx.mpCostEntry.findMany({
          where: { kind: 'provider_share', payoutId: null, providerId, createdAt: { lte: until } },
          select: { id: true, amount: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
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
          include: { provider: true },
        })
        // Serializable isolation guarantees an entry is swept into one payout only
        await tx.mpCostEntry.updateMany({
          where: { id: { in: entries.map((entry) => entry.id) }, payoutId: null },
          data: { payoutId: payout.id },
        })
        return payout
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
  }

  listPayouts(): Promise<PayoutWithProvider[]> {
    return this.prisma.mpPayout.findMany({
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    })
  }
}
