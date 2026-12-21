import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { PRODUCT_REPOSITORY } from '@/modules/catalog/application/ports/product.repository.port'
import { ProductViewAssembler } from '@/modules/catalog/application/services/product-view.assembler'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SALES_STATS_PORT } from '@/shared-kernel/application/ports/sales-stats.port'

import type {
  Page,
  ProductFilter,
  ProductRepository,
} from '@/modules/catalog/application/ports/product.repository.port'
import type { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { SalesStatsPort } from '@/shared-kernel/application/ports/sales-stats.port'

const DAY_MS = 24 * 60 * 60 * 1000
const STATS_DAYS = 30
const TREND_DAYS = 14

const since = (days: number) => new Date(Date.now() - days * DAY_MS)
const dayOf = (date: Date) => date.toISOString().slice(0, 10)

export type CatalogSort = 'newest' | 'popular' | 'price_asc' | 'price_desc'

export interface CatalogQuery {
  q?: string
  productType?: string
  category?: string
  source?: string
  business?: string
  sort?: CatalogSort
  page?: number
  pageSize?: number
}

/** Public discovery: only active products of active businesses */
@Injectable()
export class CatalogService {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(SALES_STATS_PORT) private readonly sales: SalesStatsPort,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    private readonly views: ProductViewAssembler,
  ) {}

  async listProducts(query: CatalogQuery) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const filter: ProductFilter = {
      q: query.q?.trim() || undefined,
      productType: query.productType,
      category: query.category,
      source: query.source,
      businessSlug: query.business,
      publicOnly: true,
    }
    const sort = query.sort ?? 'newest'
    const { items, total } =
      sort === 'popular'
        ? await this.#listByPopularity(filter, page, pageSize)
        : await this.products.search(filter, sort, page, pageSize)
    return {
      object: 'list' as const,
      data: await this.#withStats(items),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  async getProduct(slug: string) {
    const [view] = await this.#withStats([await this.#findPublic(slug)])
    if (!view) throw new NotFoundException('Product not found')
    return view
  }

  /** Marketplace-wide figures for the last 30 days */
  async getStats() {
    const [activity, categories, businesses, apis] = await Promise.all([
      this.sales.marketActivity(since(STATS_DAYS)),
      this.products.countByCategory(),
      this.merchants.listActive(),
      this.products.count({ productType: 'api', publicOnly: true }),
    ])
    return {
      transactions30d: activity.transactions,
      volume30d: activity.volume.toString(),
      buyers30d: activity.buyers,
      sellers: businesses.length,
      apis,
      products: categories.reduce((sum, row) => sum + row.count, 0),
    }
  }

  /** Latest settled data calls, optionally for one product */
  async listActivity(query: { product?: string; limit?: number }) {
    const productId = query.product ? (await this.#findPublic(query.product)).id : undefined
    const calls = await this.sales.listRecentCalls({ productId, limit: query.limit ?? 10 })
    return calls.map((call) => Object.assign({}, call, { amount: call.amount.toString() }))
  }

  listCategories() {
    return this.products.countByCategory()
  }

  async #findPublic(slug: string): Promise<Product> {
    const product = await this.products.findBySlug(slug)
    if (!product?.isPublic) throw new NotFoundException('Product not found')
    const business = await this.merchants.findById(product.businessId)
    if (business?.status !== 'active') throw new NotFoundException('Product not found')
    return product
  }

  /** Orders the matches by settled payments in the last 30 days, busiest first */
  async #listByPopularity(
    filter: ProductFilter,
    page: number,
    pageSize: number,
  ): Promise<Page<Product>> {
    const ids = await this.products.searchIds(filter)
    const callsOf = await this.sales.settledCounts(ids, since(STATS_DAYS))
    const skip = (page - 1) * pageSize
    const pageIds = ids
      .toSorted((a, b) => (callsOf.get(b) ?? 0) - (callsOf.get(a) ?? 0))
      .slice(skip, skip + pageSize)
    return { items: await this.products.findByIds(pageIds), total: ids.length }
  }

  async #withStats(products: Product[]) {
    const ids = products.map((product) => product.id)
    const [views, activity, daily] = await Promise.all([
      this.views.toPublic(products),
      this.sales.productActivity(ids, since(STATS_DAYS)),
      this.sales.productDailyCalls(ids, since(TREND_DAYS)),
    ])
    const activityOf = new Map(activity.map((row) => [row.productId, row]))
    const callsOn = new Map(daily.map((row) => [`${row.productId}:${row.day}`, row.calls]))
    const days = Array.from({ length: TREND_DAYS }, (_, index) =>
      dayOf(since(TREND_DAYS - 1 - index)),
    )
    return views.map((view) => {
      const row = activityOf.get(view.id)
      return Object.assign({}, view, {
        stats: {
          calls30d: row?.calls ?? 0,
          volume30d: (row?.volume ?? 0n).toString(),
          buyers30d: row?.buyers ?? 0,
          successRate: row && row.attempts > 0 ? row.calls / row.attempts : null,
          lastCallAt: row?.lastCallAt ?? null,
          daily: days.map((day) => callsOn.get(`${view.id}:${day}`) ?? 0),
        },
      })
    })
  }
}
