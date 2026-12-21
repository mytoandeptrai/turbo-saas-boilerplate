import { BadGatewayException, ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GatewayService } from '@/modules/gateway/application/services/gateway.service'
import { InsufficientCreditsError } from '@/shared-kernel/application/ports/credit.port'
import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'

import type { DataSourcePort } from '@/modules/gateway/application/ports/data-source.port'
import type { CachePort } from '@/shared-kernel/application/ports/cache.port'
import type { CatalogPort, ProductSnapshot } from '@/shared-kernel/application/ports/catalog.port'
import type { CreditPort } from '@/shared-kernel/application/ports/credit.port'
import type {
  FacilitatorPort,
  PaymentAuthorization,
  SignedPayment,
} from '@/shared-kernel/application/ports/facilitator.port'
import type {
  LedgerPort,
  SettledSale,
  UnpaidAttempt,
} from '@/shared-kernel/application/ports/ledger.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { SourcingPort } from '@/shared-kernel/application/ports/sourcing.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'

const PAYER = '0xagent'

const product: ProductSnapshot = {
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
  stock: null,
  credits: 2,
  sample: { tempC: 27 },
  apiSource: {
    upstreamUrl: 'https://secret.example/v1',
    providerId: 'prov1',
    shareBps: null,
    unitCost: 0n,
    cacheTtl: 60,
    timeoutMs: 1000,
  },
}

const digest = (payment: PaymentAuthorization) => JSON.stringify(payment)

/** Signs by serialising the payload; a payment verifies when its signature still matches */
function fakeFacilitator() {
  return {
    sign: vi.fn(
      (payment: PaymentAuthorization): SignedPayment => ({
        ...payment,
        signature: digest(payment),
      }),
    ),
    verify: vi.fn(({ signature, ...payment }: SignedPayment) =>
      Promise.resolve(
        signature === digest(payment)
          ? { isValid: true }
          : { isValid: false, invalidReason: 'invalid_signature' },
      ),
    ),
    settle: vi.fn().mockResolvedValue({ success: true, txHash: '0xhash' }),
    transfer: vi.fn(),
    walletOf: vi.fn(),
  }
}

function setup() {
  const sales: SettledSale[] = []
  const attempts: UnpaidAttempt[] = []
  const store = new Map<string, unknown>()
  const catalog = { findBySlug: vi.fn().mockResolvedValue(product) }
  const merchants = {
    findById: vi.fn().mockResolvedValue({
      id: 'b1',
      status: 'active',
      isCompany: true,
      signetBusinessId: 'biz_1',
    }),
  }
  const sourcing = {
    findProvidersByIds: vi
      .fn()
      .mockResolvedValue([{ id: 'prov1', shareBps: 9000, status: 'active' }]),
  }
  const credits = {
    balanceOf: vi.fn().mockResolvedValue(10),
    debit: vi.fn().mockResolvedValue(undefined),
  }
  const ledger = {
    findByIdempotencyKey: vi.fn().mockResolvedValue(null),
    recordSale: vi.fn((sale: SettledSale) => {
      sales.push(sale)
      return Promise.resolve({
        bizTxId: sale.bizTxId,
        productId: sale.productId,
        kind: sale.kind,
        payer: sale.payer,
        amount: sale.creditsUsed > 0 ? 0n : sale.price,
        creditsUsed: sale.creditsUsed,
        txHash: sale.txHash,
        cacheHit: sale.cacheHit,
      })
    }),
    recordAttempt: vi.fn((attempt: UnpaidAttempt) => {
      attempts.push(attempt)
      return Promise.resolve()
    }),
  }
  const unitOfWork: UnitOfWork = { run: (work) => work() }
  const cache = {
    get: vi.fn((key: string) => Promise.resolve(store.get(key))),
    set: vi.fn((key: string, value: unknown) => {
      store.set(key, value)
      return Promise.resolve()
    }),
  }
  const dataSource = { fetch: vi.fn().mockResolvedValue({ tempC: 27 }) }
  const facilitator = fakeFacilitator()
  const service = new GatewayService(
    catalog as unknown as CatalogPort,
    merchants as unknown as MerchantPort,
    sourcing as unknown as SourcingPort,
    credits as CreditPort,
    ledger as LedgerPort,
    unitOfWork,
    facilitator as unknown as FacilitatorPort,
    dataSource as DataSourcePort,
    cache as unknown as CachePort,
  )
  const sign = async (scheme: 'exact' | 'credit' = 'exact') =>
    (await service.sign({ slug: 'weather', scheme, payer: PAYER })).header
  return { service, ledger, credits, dataSource, facilitator, sales, attempts, sign }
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

  it('delivers data, settles and reports the sale with its provider share', async () => {
    const result = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign(),
      query: {},
    })

    expect(result).toMatchObject({ kind: 'ok', data: { tempC: 27 } })
    expect(context.sales).toHaveLength(1)
    expect(context.sales[0]).toMatchObject({
      kind: 'api_call',
      source: 'C',
      soldByOperator: true,
      price: 20_000n,
      creditsUsed: 0,
      txHash: '0xhash',
      sourcing: { providerId: 'prov1', providerShareBps: 9000 },
    })
    expect(context.credits.debit).not.toHaveBeenCalled()
  })

  it('rejects a tampered payment without fetching or charging', async () => {
    const header = await context.sign()
    const payment = JSON.parse(Buffer.from(header, 'base64').toString()) as { from: string }
    payment.from = '0xsomeone-else'
    const forged = Buffer.from(JSON.stringify(payment)).toString('base64')

    const result = await context.service.call({ slug: 'weather', paymentHeader: forged, query: {} })

    expect(result).toMatchObject({ kind: 'payment_required', body: { error: 'invalid_signature' } })
    expect(context.dataSource.fetch).not.toHaveBeenCalled()
    expect(context.sales).toHaveLength(0)
  })

  it('does not charge when the upstream fails, and keeps the key reusable', async () => {
    context.dataSource.fetch.mockRejectedValueOnce(new Error('Upstream data source unavailable'))
    const paymentHeader = await context.sign()
    const { settle } = context.facilitator

    await expect(
      context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} }),
    ).rejects.toBeInstanceOf(BadGatewayException)

    expect(settle).not.toHaveBeenCalled()
    expect(context.sales).toHaveLength(0)
    expect(context.attempts[0]).toMatchObject({ status: 'not_charged' })
    expect(context.attempts[0]?.idempotencyKey).not.toBe('k1')

    const retry = await context.service.call({
      slug: 'weather',
      paymentHeader,
      idempotencyKey: 'k1',
      query: {},
    })
    expect(retry.kind).toBe('ok')
    expect(context.sales[0]).toMatchObject({ idempotencyKey: 'k1' })
  })

  it('replays an idempotent request without settling twice', async () => {
    const paymentHeader = await context.sign()
    await context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} })
    context.ledger.findByIdempotencyKey.mockResolvedValue({
      bizTxId: context.sales[0]!.bizTxId,
      productId: 'p1',
      kind: 'api_call',
      payer: PAYER,
      amount: 20_000n,
      creditsUsed: 0,
      txHash: '0xhash',
      cacheHit: false,
    })

    const replay = await context.service.call({
      slug: 'weather',
      paymentHeader,
      idempotencyKey: 'k1',
      query: {},
    })

    expect(replay).toMatchObject({ kind: 'ok', receipt: { replayed: true } })
    expect(context.sales).toHaveLength(1)
    expect(context.facilitator.settle).toHaveBeenCalledTimes(1)
  })

  it('refuses a payment authorization that was already spent', async () => {
    context.ledger.recordSale.mockRejectedValueOnce(new DuplicateTransactionError())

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
    expect(context.facilitator.settle).not.toHaveBeenCalled()
    expect(context.credits.debit).toHaveBeenCalledWith(
      expect.objectContaining({ businessId: 'b1', payer: PAYER, credits: 2 }),
    )
    expect(context.sales[0]).toMatchObject({
      kind: 'credit_call',
      price: 20_000n,
      creditsUsed: 2,
      txHash: null,
    })
  })

  it('asks for payment again when credits run out', async () => {
    context.credits.balanceOf.mockResolvedValueOnce(1)
    const low = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })
    expect(low).toMatchObject({ body: { error: 'insufficient_credits' } })
    expect(context.dataSource.fetch).not.toHaveBeenCalled()

    // Balance drained by a concurrent call between the check and the debit
    context.credits.debit.mockRejectedValueOnce(new InsufficientCreditsError())
    const raced = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })
    expect(raced).toMatchObject({ body: { error: 'insufficient_credits' } })
  })
})
