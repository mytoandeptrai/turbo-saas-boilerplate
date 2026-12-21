import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'

import type {
  Page,
  ProductFilter,
  ProductRepository,
  ProductSort,
} from '@/modules/catalog/application/ports/product.repository.port'
import type { ProductStatus } from '@/modules/catalog/domain/enums/product-status.enum'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpApiSource, MpProduct, Prisma } from '@workspace/database'

const WITH_SOURCE = { apiSource: true } as const

type ProductRow = MpProduct & { apiSource: MpApiSource | null }

const toWhere = (filter: ProductFilter): Prisma.MpProductWhereInput => ({
  productType: filter.productType,
  category: filter.category,
  source: filter.source,
  businessId: filter.businessId,
  ...(filter.publicOnly ? { status: 'active' } : {}),
  // A listing is public only while its merchant is active (checked through the foreign key)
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
})

@Injectable()
export class ProductRepositoryImpl implements ProductRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  async findById(id: string): Promise<Product | null> {
    const row = await this.txHost.tx.mpProduct.findUnique({ where: { id }, include: WITH_SOURCE })
    return row ? this.#toDomain(row) : null
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const row = await this.txHost.tx.mpProduct.findUnique({
      where: { slug },
      include: WITH_SOURCE,
    })
    return row ? this.#toDomain(row) : null
  }

  async findBySlugs(slugs: string[]): Promise<Product[]> {
    const rows = await this.txHost.tx.mpProduct.findMany({
      where: { slug: { in: slugs } },
      include: WITH_SOURCE,
    })
    return rows.map((row) => this.#toDomain(row))
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    const rows = await this.txHost.tx.mpProduct.findMany({
      where: { id: { in: ids } },
      include: WITH_SOURCE,
    })
    const byId = new Map(rows.map((row) => [row.id, row]))
    return ids.flatMap((id) => {
      const row = byId.get(id)
      return row ? [this.#toDomain(row)] : []
    })
  }

  async search(
    filter: ProductFilter,
    sort: ProductSort,
    page: number,
    pageSize: number,
  ): Promise<Page<Product>> {
    const where = toWhere(filter)
    const orderBy: Prisma.MpProductOrderByWithRelationInput[] =
      sort === 'newest'
        ? [{ createdAt: 'desc' }, { slug: 'asc' }]
        : [{ price: sort === 'price_asc' ? 'asc' : 'desc' }, { slug: 'asc' }]
    const [rows, total] = await Promise.all([
      this.txHost.tx.mpProduct.findMany({
        where,
        include: WITH_SOURCE,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.txHost.tx.mpProduct.count({ where }),
    ])
    return { items: rows.map((row) => this.#toDomain(row)), total }
  }

  async searchIds(filter: ProductFilter): Promise<string[]> {
    const rows = await this.txHost.tx.mpProduct.findMany({
      where: toWhere(filter),
      select: { id: true },
      orderBy: { slug: 'asc' },
    })
    return rows.map((row) => row.id)
  }

  count(filter: ProductFilter): Promise<number> {
    return this.txHost.tx.mpProduct.count({ where: toWhere(filter) })
  }

  async countByCategory(): Promise<{ category: string; count: number }[]> {
    const rows = await this.txHost.tx.mpProduct.groupBy({
      by: ['category'],
      where: toWhere({ publicOnly: true }),
      _count: { _all: true },
      orderBy: { category: 'asc' },
    })
    return rows.map((row) => ({ category: row.category, count: row._count._all }))
  }

  async save(product: Product): Promise<void> {
    if (!product.isNew) {
      const { apiSource, ...changes } = product.changes
      await this.txHost.tx.mpProduct.update({
        where: { id: product.id },
        data: { ...changes, apiSource: apiSource ? { update: apiSource } : undefined },
      })
      return
    }
    const { apiSource, sample, ...data } = product.toProps()
    await this.txHost.tx.mpProduct.create({
      data: {
        ...data,
        sample:
          sample === null || sample === undefined ? undefined : (sample as Prisma.InputJsonValue),
        apiSource: apiSource ? { create: apiSource } : undefined,
      },
    })
  }

  async delete(id: string): Promise<void> {
    await this.txHost.tx.mpProduct.deleteMany({ where: { id } })
  }

  async takeStock(productId: string, quantity: number): Promise<boolean> {
    const { count } = await this.txHost.tx.mpProduct.updateMany({
      where: { id: productId, OR: [{ stock: null }, { stock: { gte: quantity } }] },
      data: { stock: { decrement: quantity } },
    })
    return count > 0
  }

  #toDomain({ apiSource, ...row }: ProductRow): Product {
    return Product.reconstitute({
      id: row.id,
      businessId: row.businessId,
      slug: row.slug,
      productType: row.productType,
      name: row.name,
      description: row.description,
      category: row.category,
      price: row.price,
      currency: row.currency,
      network: row.network,
      payTo: row.payTo,
      source: row.source,
      status: row.status as ProductStatus,
      stock: row.stock,
      imageUrl: row.imageUrl,
      credits: row.credits,
      sample: row.sample,
      apiSource: apiSource
        ? {
            upstreamUrl: apiSource.upstreamUrl,
            providerId: apiSource.providerId,
            datasetId: apiSource.datasetId,
            shareBps: apiSource.shareBps,
            unitCost: apiSource.unitCost,
            cacheTtl: apiSource.cacheTtl,
            timeoutMs: apiSource.timeoutMs,
          }
        : null,
      createdAt: row.createdAt,
    })
  }
}
