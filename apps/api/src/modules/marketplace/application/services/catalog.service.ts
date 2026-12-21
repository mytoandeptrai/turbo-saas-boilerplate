import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { toBusinessView, toProductView } from '@/modules/marketplace/application/mappers'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'

import type { MarketplaceRepository } from '@/modules/marketplace/application/ports/marketplace.repository.port'

export interface CatalogQuery {
  q?: string
  productType?: string
  category?: string
  source?: string
  business?: string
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
      page,
      pageSize,
    })
    return {
      object: 'list' as const,
      data: items.map(toProductView),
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
    return toProductView(product)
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
