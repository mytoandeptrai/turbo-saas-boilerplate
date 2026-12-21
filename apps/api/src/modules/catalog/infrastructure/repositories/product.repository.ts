import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpApiSource, MpProduct } from '@workspace/database'
import { Brackets, In } from 'typeorm'

import { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'
import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'

import type {
  Page,
  ProductFilter,
  ProductRepository,
  ProductSort,
} from '@/modules/catalog/application/ports/product.repository.port'
import type { ProductStatus } from '@/modules/catalog/domain/enums/product-status.enum'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { JsonValue } from '@workspace/database'
import type { SelectQueryBuilder } from 'typeorm'

const WITH_SOURCE = { apiSource: true } as const

/** Restricts a `product` query (already joined to `business`) to the filter */
function applyFilter(
  query: SelectQueryBuilder<MpProduct>,
  filter: ProductFilter,
): SelectQueryBuilder<MpProduct> {
  if (filter.productType !== undefined) {
    query.andWhere('product.productType = :productType', { productType: filter.productType })
  }
  if (filter.category !== undefined) {
    query.andWhere('product.category = :category', { category: filter.category })
  }
  if (filter.source !== undefined) {
    query.andWhere('product.source = :source', { source: filter.source })
  }
  if (filter.businessId !== undefined) {
    query.andWhere('product.businessId = :businessId', { businessId: filter.businessId })
  }
  if (filter.status !== undefined) {
    query.andWhere('product.status = :status', { status: filter.status })
  }
  if (filter.excludeTypes?.length) {
    query.andWhere('product.productType NOT IN (:...excludeTypes)', {
      excludeTypes: filter.excludeTypes,
    })
  }
  if (filter.excludeSources?.length) {
    query.andWhere('(product.source IS NULL OR product.source NOT IN (:...excludeSources))', {
      excludeSources: filter.excludeSources,
    })
  }
  if (filter.businessSlug) {
    query.andWhere('business.slug = :businessSlug', { businessSlug: filter.businessSlug })
  }
  // A listing is public only while its merchant is active (checked through the foreign key)
  if (filter.publicOnly) {
    query.andWhere("product.status = 'active'").andWhere("business.status = 'active'")
  }
  if (filter.q) {
    query.andWhere(
      new Brackets((any) => {
        any
          .where('product.name ILIKE :q')
          .orWhere('product.description ILIKE :q')
          .orWhere('product.slug ILIKE :q')
      }),
      { q: `%${escapeLike(filter.q)}%` },
    )
  }
  return query
}

@Injectable()
export class ProductRepositoryImpl implements ProductRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #products() {
    return this.txHost.tx.getRepository(MpProduct)
  }

  #filtered(filter: ProductFilter): SelectQueryBuilder<MpProduct> {
    return applyFilter(
      this.#products.createQueryBuilder('product').innerJoin('product.business', 'business'),
      filter,
    )
  }

  async findById(id: string): Promise<Product | null> {
    const row = await this.#products.findOne({ where: { id }, relations: WITH_SOURCE })
    return row ? this.#toDomain(row) : null
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const row = await this.#products.findOne({ where: { slug }, relations: WITH_SOURCE })
    return row ? this.#toDomain(row) : null
  }

  async findBySlugs(slugs: string[]): Promise<Product[]> {
    if (slugs.length === 0) return []
    const rows = await this.#products.find({ where: { slug: In(slugs) }, relations: WITH_SOURCE })
    return rows.map((row) => this.#toDomain(row))
  }

  async findByIds(ids: string[]): Promise<Product[]> {
    if (ids.length === 0) return []
    const rows = await this.#products.find({ where: { id: In(ids) }, relations: WITH_SOURCE })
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
    const query = this.#filtered(filter).leftJoinAndSelect('product.apiSource', 'apiSource')
    if (sort === 'newest') {
      query.orderBy('product.createdAt', 'DESC')
    } else {
      query.orderBy('product.price', sort === 'price_asc' ? 'ASC' : 'DESC')
    }
    // The source is one-to-one, so row-level paging is exact
    const [rows, total] = await query
      .addOrderBy('product.slug', 'ASC')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getManyAndCount()
    return { items: rows.map((row) => this.#toDomain(row)), total }
  }

  async searchIds(filter: ProductFilter): Promise<string[]> {
    const rows = await this.#filtered(filter)
      .select('product.id', 'id')
      .orderBy('product.slug', 'ASC')
      .getRawMany<{ id: string }>()
    return rows.map((row) => row.id)
  }

  count(filter: ProductFilter): Promise<number> {
    return this.#filtered(filter).getCount()
  }

  countByCategory(filter: ProductFilter = {}): Promise<{ category: string; count: number }[]> {
    return this.#filtered({ ...filter, publicOnly: true })
      .select('product.category', 'category')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('product.category')
      .orderBy('product.category', 'ASC')
      .getRawMany<{ category: string; count: number }>()
  }

  async save(product: Product): Promise<void> {
    if (!product.isNew) {
      const { apiSource, ...changes } = product.changes
      // One transaction: the listing and its source change together or not at all
      await this.txHost.withTransaction(async () => {
        // Also bumps updated_at when only the source changed
        await this.#products.update({ id: product.id }, changes)
        if (apiSource && Object.keys(apiSource).length > 0) {
          await this.txHost.tx
            .getRepository(MpApiSource)
            .update({ productId: product.id }, apiSource)
        }
      })
      return
    }
    await this.txHost.withTransaction(() => this.#insert(product))
  }

  async #insert(product: Product): Promise<void> {
    const { apiSource, sample, ...data } = product.toProps()
    await this.#products.insert({ ...data, sample: (sample as JsonValue | undefined) ?? null })
    if (apiSource) {
      await this.txHost.tx
        .getRepository(MpApiSource)
        .insert({ ...apiSource, productId: product.id })
    }
  }

  async lockCatalog(businessId: string): Promise<void> {
    // NO KEY UPDATE: rows that reference the business can still be inserted meanwhile
    await this.txHost.tx.query(`SELECT id FROM mp_businesses WHERE id = $1 FOR NO KEY UPDATE`, [
      businessId,
    ])
  }

  async replaceAllOfBusiness(businessId: string, products: Product[]): Promise<void> {
    await this.txHost.withTransaction(async () => {
      const current = await this.#products.find({ where: { businessId }, select: { id: true } })
      const kept = new Set(products.map((product) => product.id))
      const removed = current.filter((row) => !kept.has(row.id)).map((row) => row.id)
      await this.#remove(removed)

      const existing = new Set(current.map((row) => row.id))
      const sources = this.txHost.tx.getRepository(MpApiSource)
      for (const product of products) {
        if (!existing.has(product.id)) {
          await this.#insert(product)
          continue
        }
        // Same product_id as before: the row is overwritten so its history stays linked
        const { apiSource, sample, createdAt: _createdAt, ...data } = product.toProps()
        await this.#products.update(
          { id: product.id },
          { ...data, sample: (sample as JsonValue | undefined) ?? null },
        )
        await sources.delete({ productId: product.id })
        if (apiSource) await sources.insert({ ...apiSource, productId: product.id })
      }
    })
  }

  async delete(id: string): Promise<void> {
    await this.txHost.withTransaction(() => this.#remove([id]))
  }

  /** Transactions of a removed product keep their row and its name, and lose the product link */
  async #remove(ids: string[]): Promise<void> {
    if (ids.length === 0) return
    // Waits for sales being recorded against these products, so their names are copied too
    await this.txHost.tx.query(`SELECT id FROM mp_products WHERE id = ANY($1::uuid[]) FOR UPDATE`, [
      ids,
    ])
    await this.txHost.tx.query(
      `UPDATE mp_transactions AS t SET product_name = p.name
       FROM mp_products AS p
       WHERE t.product_id = p.id AND p.id = ANY($1::uuid[])`,
      [ids],
    )
    await this.#products.delete({ id: In(ids) })
  }

  async takeStock(productId: string, quantity: number): Promise<boolean> {
    // Guarded decrement: concurrent orders cannot oversell; null stock is unlimited
    const result = await this.#products
      .createQueryBuilder()
      .update()
      .set({ stock: () => 'stock - :quantity' })
      .where('id = :productId AND (stock IS NULL OR stock >= :quantity)', { productId, quantity })
      .execute()
    return (result.affected ?? 0) > 0
  }

  #toDomain({ apiSource, ...row }: MpProduct): Product {
    return Product.reconstitute({
      id: row.id,
      merchantId: row.merchantId,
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
      tags: row.tags,
      httpMethod: row.httpMethod,
      dynamic: row.dynamic,
      dynamicExamples: row.dynamicExamples,
      status: row.status as ProductStatus,
      stock: row.stock,
      imageUrl: row.imageUrl,
      credits: row.credits,
      sample: row.sample,
      apiSource: apiSource
        ? {
            upstreamUrl: apiSource.upstreamUrl,
            authHeader: apiSource.authHeader,
            authValueEnc: apiSource.authValueEnc,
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
