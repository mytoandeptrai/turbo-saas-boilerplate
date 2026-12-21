import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { toBusinessView, toProductView } from '@/modules/marketplace/application/mappers'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'

import type {
  MarketplaceRepository,
  ProductSort,
  ProductWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'

const DAY_MS = 24 * 60 * 60 * 1000
const STATS_DAYS = 30
const TREND_DAYS = 14

const since = (days: number) => new Date(Date.now() - days * DAY_MS)
const dayOf = (date: Date) => date.toISOString().slice(0, 10)

export interface CatalogQuery {
  q?: string
  productType?: string
  category?: string
  source?: string
  business?: string
  sort?: ProductSort
  page?: number
  pageSize?: number
}

/** Public discovery: only active products of active businesses */
@Injectable()
export class CatalogService {
  constructor(@Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository) {}

  async listProducts(query: CatalogQuery) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.repository.listProducts({
      q: query.q?.trim() || undefined,
      productType: query.productType,
      category: query.category,
      source: query.source,
      businessSlug: query.business,
      publicOnly: true,
      sort: query.sort,
      page,
      pageSize,
    })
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
    const product = await this.repository.findProductBySlug(slug)
    if (!product || product.status !== 'active' || product.business.status !== 'active') {
      throw new NotFoundException('Product not found')
    }
    const [view] = await this.#withStats([product])
    return view!
  }

  /** Marketplace-wide figures for the last 30 days */
  async getStats() {
    const [activity, categories, businesses, apis] = await Promise.all([
      this.repository.marketActivity(since(STATS_DAYS)),
      this.repository.listCategories(),
      this.repository.listBusinesses({ status: 'active' }),
      this.repository.listProducts({ productType: 'api', publicOnly: true, page: 1, pageSize: 1 }),
    ])
    return {
      transactions30d: activity.transactions,
      volume30d: activity.volume.toString(),
      buyers30d: activity.buyers,
      sellers: businesses.length,
      apis: apis.total,
      products: categories.reduce((sum, row) => sum + row.count, 0),
    }
  }

  /** Latest settled data calls, optionally for one product */
  async listActivity(query: { product?: string; limit?: number }) {
    let productId: string | undefined
    if (query.product) {
      productId = (await this.getProduct(query.product)).id
    }
    const calls = await this.repository.listRecentCalls({ productId, limit: query.limit ?? 10 })
    return calls.flatMap((call) =>
      call.product
        ? [
            {
              id: call.id,
              kind: call.kind,
              productSlug: call.product.slug,
              productName: call.product.name,
              payer: call.payer,
              amount: call.amount.toString(),
              creditsUsed: call.creditsUsed,
              cacheHit: call.cacheHit,
              txHash: call.txHash,
              createdAt: call.createdAt,
            },
          ]
        : [],
    )
  }

  async #withStats(products: ProductWithRelations[]) {
    const ids = products.map((product) => product.id)
    const [activity, daily] = await Promise.all([
      this.repository.productActivity(ids, since(STATS_DAYS)),
      this.repository.productDailyCalls(ids, since(TREND_DAYS)),
    ])
    const activityOf = new Map(activity.map((row) => [row.productId, row]))
    const callsOn = new Map(daily.map((row) => [`${row.productId}:${row.day}`, row.calls]))
    const days = Array.from({ length: TREND_DAYS }, (_, index) =>
      dayOf(since(TREND_DAYS - 1 - index)),
    )
    return products.map((product) => {
      const row = activityOf.get(product.id)
      return {
        ...toProductView(product),
        stats: {
          calls30d: row?.calls ?? 0,
          volume30d: (row?.volume ?? 0n).toString(),
          buyers30d: row?.buyers ?? 0,
          successRate: row && row.attempts > 0 ? row.calls / row.attempts : null,
          lastCallAt: row?.lastCallAt ?? null,
          daily: days.map((day) => callsOn.get(`${product.id}:${day}`) ?? 0),
        },
      }
    })
  }

  listCategories() {
    return this.repository.listCategories()
  }

  async listBusinesses(q?: string) {
    const businesses = await this.repository.listBusinesses({ status: 'active', q })
    return businesses.map(toBusinessView)
  }

  async getBusiness(slug: string) {
    const business = await this.repository.findBusinessBySlug(slug)
    if (!business || business.status !== 'active') {
      throw new NotFoundException('Business not found')
    }
    return toBusinessView(business)
  }
}
