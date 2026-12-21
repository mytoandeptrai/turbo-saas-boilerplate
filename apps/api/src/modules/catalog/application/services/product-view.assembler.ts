import { Inject, Injectable } from '@nestjs/common'

import { DATA_GATEWAY_PATH } from '@/shared-kernel/application/ports/catalog.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SOURCING_PORT } from '@/shared-kernel/application/ports/sourcing.port'

import type { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'
import type {
  MerchantPort,
  MerchantSnapshot,
} from '@/shared-kernel/application/ports/merchant.port'
import type {
  ProviderSnapshot,
  SourcingPort,
} from '@/shared-kernel/application/ports/sourcing.port'

/** Public shape: never includes the upstream configuration */
function toProductView(product: Product, business: MerchantSnapshot) {
  const props = product.toProps()
  return {
    id: props.id,
    slug: props.slug,
    productType: props.productType,
    name: props.name,
    description: props.description,
    category: props.category,
    price: props.price.toString(),
    currency: props.currency,
    network: props.network,
    payTo: props.payTo,
    source: props.source,
    tags: props.tags,
    httpMethod: props.httpMethod,
    dynamic: props.dynamic,
    dynamicExamples: props.dynamicExamples,
    status: props.status as string,
    stock: props.stock,
    imageUrl: props.imageUrl,
    credits: props.credits,
    sample: (props.sample ?? null) as Record<string, unknown> | null,
    // A dynamic product takes one more path segment: the caller's value
    endpoint: props.productType === 'api' ? `${DATA_GATEWAY_PATH}/${props.slug}` : null,
    business: {
      id: business.id,
      slug: business.slug,
      name: business.name,
      signetBusinessId: business.signetBusinessId,
      isCompany: business.isCompany,
    },
    createdAt: props.createdAt,
  }
}

/** Builds product read models, joining the merchant and provider through their ports */
@Injectable()
export class ProductViewAssembler {
  constructor(
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(SOURCING_PORT) private readonly sourcing: SourcingPort,
  ) {}

  async toPublic(products: Product[]) {
    const businesses = await this.#businessesOf(products)
    return products.flatMap((product) => {
      const business = businesses.get(product.businessId)
      return business ? [toProductView(product, business)] : []
    })
  }

  /** Owner/admin shape: adds the upstream configuration, without its credential */
  async toManaged(products: Product[]) {
    const [businesses, providers] = await Promise.all([
      this.#businessesOf(products),
      this.#providersOf(products),
    ])
    return products.flatMap((product) => {
      const business = businesses.get(product.businessId)
      if (!business) return []
      const source = product.apiSource
      const provider = source?.providerId ? providers.get(source.providerId) : undefined
      return [
        {
          ...toProductView(product, business),
          apiSource: source
            ? {
                upstreamUrl: source.upstreamUrl,
                // The credential itself never leaves the backend
                authHeader: source.authHeader,
                providerName: provider?.name ?? null,
                shareBps: source.shareBps ?? provider?.shareBps ?? null,
                unitCost: source.unitCost.toString(),
                cacheTtl: source.cacheTtl,
              }
            : null,
        },
      ]
    })
  }

  async toManagedOne(product: Product) {
    const [view] = await this.toManaged([product])
    return view!
  }

  async #businessesOf(products: Product[]): Promise<Map<string, MerchantSnapshot>> {
    const businesses = await this.merchants.findByIds(products.map((p) => p.businessId))
    return new Map(businesses.map((business) => [business.id, business]))
  }

  async #providersOf(products: Product[]): Promise<Map<string, ProviderSnapshot>> {
    const ids = products.flatMap((product) => product.apiSource?.providerId ?? [])
    const providers = await this.sourcing.findProvidersByIds(ids)
    return new Map(providers.map((provider) => [provider.id, provider]))
  }
}
