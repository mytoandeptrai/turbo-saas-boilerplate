import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CatalogService } from '@/modules/catalog/application/services/catalog.service'
import { ProductViewAssembler } from '@/modules/catalog/application/services/product-view.assembler'
import { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'
import { ProductStatus } from '@/modules/catalog/domain/enums/product-status.enum'

import type { FeatureFlags } from '@/app/features/feature-flags.service'
import type { ProductRepository } from '@/modules/catalog/application/ports/product.repository.port'
import type { ProductProps } from '@/modules/catalog/domain/aggregates/product.aggregate'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { SalesStatsPort } from '@/shared-kernel/application/ports/sales-stats.port'
import type { SourcingPort } from '@/shared-kernel/application/ports/sourcing.port'

const DAY_MS = 24 * 60 * 60 * 1000
const dayAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10)

const business = {
  id: 'b1',
  slug: 'acme',
  name: 'Acme',
  category: 'data',
  status: 'active',
  isCompany: false,
}

const product = (id: string, overrides: Partial<ProductProps> = {}) =>
  Product.reconstitute({
    id,
    businessId: 'b1',
    slug: id,
    productType: 'api',
    name: id,
    description: '',
    category: 'crypto',
    price: 50_000n,
    currency: 'USDC',
    network: 'base-sepolia',
    payTo: '0xpay',
    source: 'C',
    status: ProductStatus.ACTIVE,
    stock: null,
    imageUrl: null,
    credits: null,
    sample: null,
    apiSource: {
      upstreamUrl: 'https://secret.example/v1',
      providerId: null,
      datasetId: null,
      shareBps: null,
      unitCost: 0n,
      cacheTtl: 60,
      timeoutMs: 1000,
    },
    createdAt: new Date(),
    ...overrides,
  } as ProductProps)

describe('catalog service', () => {
  const products = {
    search: vi.fn(),
    searchIds: vi.fn(),
    findByIds: vi.fn(),
    findBySlug: vi.fn(),
  }
  const sales = {
    productActivity: vi.fn(),
    productDailyCalls: vi.fn(),
    settledCounts: vi.fn(),
    listRecentCalls: vi.fn(),
  }
  const merchants = { findById: vi.fn(), findByIds: vi.fn() }
  const sourcing = { findProvidersByIds: vi.fn() }
  const service = new CatalogService(
    products as unknown as ProductRepository,
    sales as unknown as SalesStatsPort,
    merchants as unknown as MerchantPort,
    new ProductViewAssembler(
      merchants as unknown as MerchantPort,
      sourcing as unknown as SourcingPort,
    ),
    {
      isEnabled: () => true,
      hiddenProducts: () => ({ excludeTypes: [], excludeSources: [] }),
    } as unknown as FeatureFlags,
  )

  beforeEach(() => {
    vi.resetAllMocks()
    sales.productActivity.mockResolvedValue([])
    sales.productDailyCalls.mockResolvedValue([])
    merchants.findById.mockResolvedValue(business)
    merchants.findByIds.mockResolvedValue([business])
    sourcing.findProvidersByIds.mockResolvedValue([])
  })

  it('attaches 30-day activity and a zero-filled daily trend to each product', async () => {
    products.search.mockResolvedValue({ items: [product('busy'), product('idle')], total: 2 })
    const lastCallAt = new Date()
    sales.productActivity.mockResolvedValue([
      { productId: 'busy', calls: 9, volume: 450_000n, buyers: 3, attempts: 10, lastCallAt },
    ])
    sales.productDailyCalls.mockResolvedValue([
      { productId: 'busy', day: dayAgo(0), calls: 4 },
      { productId: 'busy', day: dayAgo(13), calls: 2 },
    ])

    const { data } = await service.listProducts({ sort: 'price_asc' })

    expect(products.search).toHaveBeenCalledWith(
      expect.objectContaining({ publicOnly: true }),
      'price_asc',
      1,
      20,
    )
    expect(data[0]!.stats).toEqual({
      calls30d: 9,
      volume30d: '450000',
      buyers30d: 3,
      successRate: 0.9,
      lastCallAt,
      daily: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4],
    })
    expect(data[1]!.stats).toEqual({
      calls30d: 0,
      volume30d: '0',
      buyers30d: 0,
      successRate: null,
      lastCallAt: null,
      daily: Array.from({ length: 14 }, () => 0),
    })
  })

  it('ranks by settled payments when sorted by popularity', async () => {
    products.searchIds.mockResolvedValue(['a', 'b', 'c'])
    sales.settledCounts.mockResolvedValue(
      new Map([
        ['b', 5],
        ['c', 9],
      ]),
    )
    products.findByIds.mockImplementation((ids: string[]) =>
      Promise.resolve(ids.map((id) => product(id))),
    )

    const { data, total } = await service.listProducts({ sort: 'popular', pageSize: 2 })

    expect(products.findByIds).toHaveBeenCalledWith(['c', 'b'])
    expect(data.map((item) => item.slug)).toEqual(['c', 'b'])
    expect(total).toBe(3)
  })

  it('never exposes the upstream configuration', async () => {
    products.findBySlug.mockResolvedValue(product('busy'))
    expect(JSON.stringify(await service.getProduct('busy'))).not.toContain('secret.example')
  })

  it('narrows the activity feed to one public product', async () => {
    products.findBySlug.mockResolvedValue(product('busy'))
    sales.listRecentCalls.mockResolvedValue([
      {
        id: 't1',
        kind: 'api_call',
        productSlug: 'busy',
        productName: 'busy',
        payer: '0xbuyer',
        amount: 50_000n,
        creditsUsed: 0,
        cacheHit: false,
        txHash: '0xhash',
        createdAt: new Date(),
      },
    ])

    const calls = await service.listActivity({ product: 'busy', limit: 5 })

    expect(sales.listRecentCalls).toHaveBeenCalledWith({ productId: 'busy', limit: 5 })
    expect(calls).toMatchObject([{ productSlug: 'busy', amount: '50000', txHash: '0xhash' }])
  })

  it('rejects an activity feed for a hidden product', async () => {
    products.findBySlug.mockResolvedValue(product('busy', { status: ProductStatus.HIDDEN }))
    await expect(service.listActivity({ product: 'busy' })).rejects.toBeInstanceOf(
      NotFoundException,
    )
    expect(sales.listRecentCalls).not.toHaveBeenCalled()
  })
})
