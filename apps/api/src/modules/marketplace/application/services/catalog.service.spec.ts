import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CatalogService } from '@/modules/marketplace/application/services/catalog.service'

import type {
  MarketplaceRepository,
  ProductWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'

const DAY_MS = 24 * 60 * 60 * 1000
const dayAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10)

const product = (id: string, overrides: Partial<ProductWithRelations> = {}) =>
  ({
    id,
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
    status: 'active',
    stock: null,
    imageUrl: null,
    credits: null,
    sample: null,
    createdAt: new Date(),
    business: { id: 'b1', slug: 'acme', name: 'Acme', status: 'active', isCompany: false },
    apiSource: { upstreamUrl: 'https://secret.example/v1' },
    ...overrides,
  }) as unknown as ProductWithRelations

describe('catalog service', () => {
  const repository = {
    listProducts: vi.fn(),
    findProductBySlug: vi.fn(),
    productActivity: vi.fn(),
    productDailyCalls: vi.fn(),
    listRecentCalls: vi.fn(),
  }
  const service = new CatalogService(repository as unknown as MarketplaceRepository)

  beforeEach(() => {
    vi.resetAllMocks()
    repository.productActivity.mockResolvedValue([])
    repository.productDailyCalls.mockResolvedValue([])
  })

  it('attaches 30-day activity and a zero-filled daily trend to each product', async () => {
    repository.listProducts.mockResolvedValue({
      items: [product('busy'), product('idle')],
      total: 2,
    })
    const lastCallAt = new Date()
    repository.productActivity.mockResolvedValue([
      { productId: 'busy', calls: 9, volume: 450_000n, buyers: 3, attempts: 10, lastCallAt },
    ])
    repository.productDailyCalls.mockResolvedValue([
      { productId: 'busy', day: dayAgo(0), calls: 4 },
      { productId: 'busy', day: dayAgo(13), calls: 2 },
    ])

    const { data } = await service.listProducts({ sort: 'popular' })

    expect(repository.listProducts).toHaveBeenCalledWith(
      expect.objectContaining({ sort: 'popular', publicOnly: true }),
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

  it('never exposes the upstream configuration', async () => {
    repository.findProductBySlug.mockResolvedValue(product('busy'))
    expect(JSON.stringify(await service.getProduct('busy'))).not.toContain('secret.example')
  })

  it('narrows the activity feed to one public product', async () => {
    repository.findProductBySlug.mockResolvedValue(product('busy'))
    repository.listRecentCalls.mockResolvedValue([
      {
        id: 't1',
        kind: 'api_call',
        payer: '0xbuyer',
        amount: 50_000n,
        creditsUsed: 0,
        cacheHit: false,
        txHash: '0xhash',
        createdAt: new Date(),
        product: { slug: 'busy', name: 'busy' },
      },
    ])

    const calls = await service.listActivity({ product: 'busy', limit: 5 })

    expect(repository.listRecentCalls).toHaveBeenCalledWith({ productId: 'busy', limit: 5 })
    expect(calls).toMatchObject([{ productSlug: 'busy', amount: '50000', txHash: '0xhash' }])
  })

  it('rejects an activity feed for a hidden product', async () => {
    repository.findProductBySlug.mockResolvedValue(product('busy', { status: 'hidden' }))
    await expect(service.listActivity({ product: 'busy' })).rejects.toBeInstanceOf(
      NotFoundException,
    )
    expect(repository.listRecentCalls).not.toHaveBeenCalled()
  })
})
