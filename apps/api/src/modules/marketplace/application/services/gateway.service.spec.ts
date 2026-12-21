import { BadGatewayException, ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GatewayService } from '@/modules/marketplace/application/services/gateway.service'
import {
  DuplicateTransactionError,
  InsufficientCreditsError,
} from '@/modules/marketplace/domain/errors'
import { SandboxFacilitator } from '@/modules/marketplace/infrastructure/adapters/sandbox-facilitator'

import type { DataSourcePort } from '@/modules/marketplace/application/ports/data-source.port'
import type {
  MarketplaceRepository,
  NewTransaction,
  ProductWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { CachePort } from '@/shared-kernel/application/ports/cache.port'

const PAYER = '0xagent'

const product = {
  id: 'p1',
  businessId: 'b1',
  slug: 'weather',
  productType: 'api',
  name: 'Weather',
  price: 20_000n,
  currency: 'USDC',
  network: 'base-sepolia',
  payTo: '0xmerchant',
  source: 'C',
  status: 'active',
  credits: 2,
  sample: { tempC: 27 },
  business: { id: 'b1', status: 'active', isCompany: true, signetBusinessId: 'biz_1' },
  apiSource: {
    upstreamUrl: 'https://secret.example/v1',
    providerId: 'prov1',
    shareBps: null,
    unitCost: 0n,
    cacheTtl: 60,
    timeoutMs: 1000,
    provider: { id: 'prov1', shareBps: 9000, status: 'active' },
    dataset: null,
  },
} as unknown as ProductWithRelations

function setup() {
  const recorded: NewTransaction[] = []
  const store = new Map<string, unknown>()
  const repository = {
    findProductBySlug: vi.fn().mockResolvedValue(product),
    findTransactionByIdempotencyKey: vi.fn().mockResolvedValue(null),
    getCreditBalance: vi.fn().mockResolvedValue(10),
    getSettings: vi
      .fn()
      .mockResolvedValue({ platformFeeBps: 200, signetFeeBps: 50, commissionBps: 1000 }),
    recordTransaction: vi.fn((transaction: NewTransaction) => {
      recorded.push(transaction)
      return Promise.resolve(transaction)
    }),
  }
  const cache = {
    get: vi.fn((key: string) => Promise.resolve(store.get(key))),
    set: vi.fn((key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }),
  }
  const dataSource = { fetch: vi.fn().mockResolvedValue({ tempC: 27 }) }
  const facilitator = new SandboxFacilitator()
  const service = new GatewayService(
    repository as unknown as MarketplaceRepository,
    facilitator,
    dataSource as DataSourcePort,
    cache as unknown as CachePort,
  )
  const sign = async (scheme: 'exact' | 'credit' = 'exact') =>
    (await service.sign({ slug: 'weather', scheme, payer: PAYER })).header
  return { service, repository, dataSource, facilitator, recorded, sign }
}

describe('gatewayService', () => {
  let context: ReturnType<typeof setup>

  beforeEach(() => {
    context = setup()
  })

  it('answers 402 with both payment options and no upstream details', async () => {
    const result = await context.service.call({ slug: 'weather', query: {} })

    expect(result.kind).toBe('payment_required')
    if (result.kind !== 'payment_required') return
    expect(result.body.accepts.map((accept) => accept.scheme)).toEqual(['exact', 'credit'])
    expect(result.body.accepts[0]).toMatchObject({
      maxAmountRequired: '20000',
      payTo: '0xmerchant',
    })
    expect(JSON.stringify(result.body)).not.toContain('secret.example')
    expect(context.dataSource.fetch).not.toHaveBeenCalled()
  })

  it('delivers data, settles and books the model C split', async () => {
    const result = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign(),
      query: {},
    })

    expect(result).toMatchObject({ kind: 'ok', data: { tempC: 27 } })
    expect(context.recorded).toHaveLength(1)
    expect(context.recorded[0]).toMatchObject({
      status: 'settled',
      kind: 'api_call',
      amount: 20_000n,
      revenue: 2000n,
      signetFee: 100n,
      costs: [{ kind: 'provider_share', amount: 18_000n, providerId: 'prov1' }],
    })
  })

  it('rejects a tampered payment without fetching or charging', async () => {
    const header = await context.sign()
    const payment = JSON.parse(Buffer.from(header, 'base64').toString()) as { from: string }
    payment.from = '0xsomeone-else'
    const forged = Buffer.from(JSON.stringify(payment)).toString('base64')

    const result = await context.service.call({ slug: 'weather', paymentHeader: forged, query: {} })

    expect(result).toMatchObject({ kind: 'payment_required', body: { error: 'invalid_signature' } })
    expect(context.dataSource.fetch).not.toHaveBeenCalled()
    expect(context.recorded).toHaveLength(0)
  })

  it('does not charge when the upstream fails, and keeps the key reusable', async () => {
    context.dataSource.fetch.mockRejectedValueOnce(new Error('Upstream data source unavailable'))
    const paymentHeader = await context.sign()
    const settle = vi.spyOn(context.facilitator, 'settle')

    await expect(
      context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} }),
    ).rejects.toBeInstanceOf(BadGatewayException)

    expect(settle).not.toHaveBeenCalled()
    expect(context.recorded[0]).toMatchObject({ status: 'not_charged', amount: 0n, costs: [] })
    expect(context.recorded[0]?.idempotencyKey).not.toBe('k1')

    const retry = await context.service.call({
      slug: 'weather',
      paymentHeader,
      idempotencyKey: 'k1',
      query: {},
    })
    expect(retry.kind).toBe('ok')
    expect(context.recorded[1]).toMatchObject({ status: 'settled', idempotencyKey: 'k1' })
  })

  it('replays an idempotent request without settling twice', async () => {
    const paymentHeader = await context.sign()
    await context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} })
    context.repository.findTransactionByIdempotencyKey.mockResolvedValue({
      ...context.recorded[0],
      productId: 'p1',
    })

    const replay = await context.service.call({
      slug: 'weather',
      paymentHeader,
      idempotencyKey: 'k1',
      query: {},
    })

    expect(replay).toMatchObject({ kind: 'ok', receipt: { replayed: true } })
    expect(context.recorded).toHaveLength(1)
  })

  it('refuses a payment authorization that was already spent', async () => {
    context.repository.recordTransaction.mockRejectedValueOnce(new DuplicateTransactionError())

    await expect(
      context.service.call({ slug: 'weather', paymentHeader: await context.sign(), query: {} }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('pays with credits: no money moves, credits are deducted', async () => {
    const result = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })

    expect(result).toMatchObject({ kind: 'ok', receipt: { creditsUsed: 2, amount: '0' } })
    expect(context.recorded[0]).toMatchObject({
      kind: 'credit_call',
      amount: 0n,
      creditDelta: -2,
      revenue: -18_000n,
      txHash: null,
    })
  })

  it('asks for payment again when credits run out', async () => {
    context.repository.getCreditBalance.mockResolvedValueOnce(1)
    const low = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })
    expect(low).toMatchObject({ body: { error: 'insufficient_credits' } })
    expect(context.dataSource.fetch).not.toHaveBeenCalled()

    // Balance drained by a concurrent call between the check and the debit
    context.repository.recordTransaction.mockRejectedValueOnce(new InsufficientCreditsError())
    const raced = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })
    expect(raced).toMatchObject({ body: { error: 'insufficient_credits' } })
  })
})
