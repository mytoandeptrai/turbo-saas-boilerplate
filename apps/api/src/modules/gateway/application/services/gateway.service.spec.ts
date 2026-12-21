import { ServiceUnavailableException, ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GatewayService } from '@/modules/gateway/application/services/gateway.service'
import { X402Service } from '@/modules/gateway/application/services/x402.service'
import { InsufficientCreditsError } from '@/shared-kernel/application/ports/credit.port'
import { DuplicateTransactionError } from '@/shared-kernel/application/ports/ledger.port'
import { MOCK_SETTLE_FAIL_PAYER } from '@/shared-kernel/application/ports/signet-client.port'

import type { Env } from '@/app/config/env.schema'
import type { FeatureFlags } from '@/app/features/feature-flags.service'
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
import type { SignetClient } from '@/shared-kernel/application/ports/signet-client.port'
import type { SourcingPort } from '@/shared-kernel/application/ports/sourcing.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { ConfigService } from '@nestjs/config'

const PAYER = '0xagent'

const product: ProductSnapshot = {
  id: 'p1',
  businessId: 'b1',
  slug: 'weather',
  productType: 'api',
  name: 'Weather',
  price: 20_000n,
  currency: 'USDC',
  network: 'base',
  payTo: '0xmerchant',
  source: 'C',
  dynamic: false,
  status: 'active',
  stock: null,
  credits: 2,
  sample: { tempC: 27 },
  apiSource: {
    upstreamUrl: 'https://secret.example/v1',
    authHeader: 'x-api-key',
    authValueEnc: 'enc:upstream-secret',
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
    findByBizTxId: vi.fn().mockResolvedValue(null),
    recordSale: vi.fn((sale: SettledSale) => {
      sales.push(sale)
      return Promise.resolve({
        bizTxId: sale.bizTxId,
        idempotencyKey: sale.idempotencyKey,
        productId: sale.productId,
        kind: sale.kind,
        status: 'settled',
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
  // Signet checks the payment against the terms the gateway read from the database
  const signet: SignetClient = {
    getBusinessByApiKey: vi.fn(),
    listSaTransactions: vi.fn(),
    verify: async ({ payment, amount, payTo }) => {
      const signed = payment as SignedPayment
      if (signed.to !== payTo) return { isValid: false, reason: 'pay_to_mismatch' }
      if (BigInt(signed.value) < amount) return { isValid: false, reason: 'insufficient_amount' }
      const { isValid, invalidReason } = await facilitator.verify(signed)
      return { isValid, reason: invalidReason }
    },
    settle: ({ payment }) =>
      Promise.resolve(
        (payment as SignedPayment).from === MOCK_SETTLE_FAIL_PAYER
          ? { success: false, reason: 'mock_settlement_failed' }
          : { success: true, txHash: '0xhash' },
      ),
  }
  const settle = vi.spyOn(signet, 'settle')
  const cipher = {
    encrypt: (plain: string) => `enc:${plain}`,
    decrypt: (enc: string) => enc.slice(4),
  }
  const features = {
    isEnabled: vi.fn().mockReturnValue(true),
    hiddenProducts: vi.fn().mockReturnValue({ excludeTypes: [], excludeSources: [] }),
  }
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
    signet,
    cipher,
    { get: () => 'mock' } as unknown as ConfigService<Env, true>,
    new X402Service(),
    features as unknown as FeatureFlags,
  )
  const sign = async (scheme: 'exact' | 'credit' = 'exact') =>
    (await service.sign({ slug: 'weather', scheme, payer: PAYER })).header
  return {
    service,
    ledger,
    credits,
    dataSource,
    facilitator,
    settle,
    features,
    catalog,
    sales,
    attempts,
    sign,
  }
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
    const { settle } = context

    await expect(
      context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException)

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
      status: 'settled',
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
    expect(context.settle).toHaveBeenCalledTimes(1)
  })

  it('refuses a payment authorization that was already spent', async () => {
    context.ledger.recordSale.mockRejectedValueOnce(new DuplicateTransactionError())

    await expect(
      context.service.call({ slug: 'weather', paymentHeader: await context.sign(), query: {} }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('never replays an attempt that was not paid for', async () => {
    const paymentHeader = await context.sign()
    context.ledger.findByIdempotencyKey.mockResolvedValue({
      bizTxId: 'x402-unpaid:failed',
      idempotencyKey: 'k1:failed:nonce',
      productId: 'p1',
      kind: 'api_call',
      status: 'failed',
      payer: PAYER,
      amount: 20_000n,
      creditsUsed: 0,
      txHash: null,
      cacheHit: false,
    })

    await expect(
      context.service.call({
        slug: 'weather',
        paymentHeader,
        idempotencyKey: 'k1:failed:nonce',
        query: {},
      }),
    ).rejects.toThrow('Idempotency-Key was already used')
    expect(context.dataSource.fetch).not.toHaveBeenCalled()
  })

  it('never settles the same payment twice, whatever idempotency key carries it', async () => {
    const paymentHeader = await context.sign()
    await context.service.call({ slug: 'weather', paymentHeader, idempotencyKey: 'k1', query: {} })
    context.ledger.findByBizTxId.mockResolvedValue({
      bizTxId: context.sales[0]!.bizTxId,
      idempotencyKey: 'k1',
      productId: 'p1',
      kind: 'api_call',
      status: 'settled',
      payer: PAYER,
      amount: 20_000n,
      creditsUsed: 0,
      txHash: '0xhash',
      cacheHit: false,
    })

    const again = await context.service.call({
      slug: 'weather',
      paymentHeader,
      idempotencyKey: 'k2',
      query: {},
    })

    expect(again).toMatchObject({ kind: 'ok', receipt: { replayed: true } })
    expect(context.sales).toHaveLength(1)
    expect(context.settle).toHaveBeenCalledTimes(1)
  })

  it('charges the price and wallet of the product, not what the payment claims', async () => {
    const header = await context.sign()
    context.catalog.findBySlug.mockResolvedValue({ ...product, price: 50_000n })

    const result = await context.service.call({ slug: 'weather', paymentHeader: header, query: {} })

    expect(result).toMatchObject({
      kind: 'payment_required',
      body: {
        error: 'insufficient_amount',
        accepts: expect.arrayContaining([expect.objectContaining({ maxAmountRequired: '50000' })]),
      },
    })
    expect(context.dataSource.fetch).not.toHaveBeenCalled()
  })

  it('does not record a sale when Signet fails to settle', async () => {
    const header = (
      await context.service.sign({
        slug: 'weather',
        scheme: 'exact',
        payer: MOCK_SETTLE_FAIL_PAYER,
      })
    ).header

    const result = await context.service.call({ slug: 'weather', paymentHeader: header, query: {} })

    expect(result).toMatchObject({ body: { error: 'mock_settlement_failed' } })
    expect(context.sales).toHaveLength(0)
    expect(context.attempts[0]).toMatchObject({ status: 'failed' })
  })

  it('sends the decrypted upstream credential and fills the dynamic value', async () => {
    context.catalog.findBySlug.mockResolvedValue({
      ...product,
      dynamic: true,
      apiSource: { ...product.apiSource!, upstreamUrl: 'https://secret.example/v1/<CITY>' },
    })

    await context.service.call({
      slug: 'weather',
      value: 'da nang',
      paymentHeader: await context.sign(),
      query: {},
    })

    expect(context.dataSource.fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        upstreamUrl: 'https://secret.example/v1/da%20nang',
        headers: { 'x-api-key': 'upstream-secret' },
        timeoutMs: 1000,
      }),
    )
  })

  it('offers only the exact scheme while credits are switched off', async () => {
    context.features.isEnabled.mockReturnValue(false)

    const result = await context.service.call({ slug: 'weather', query: {} })

    expect(result).toMatchObject({
      body: { accepts: [expect.objectContaining({ scheme: 'exact', network: 'base' })] },
    })
    expect(JSON.stringify(result)).not.toContain('credit')
  })

  it('pays with credits: no money moves, credits are deducted', async () => {
    const result = await context.service.call({
      slug: 'weather',
      paymentHeader: await context.sign('credit'),
      query: {},
    })

    expect(result).toMatchObject({ kind: 'ok', receipt: { creditsUsed: 2, amount: '0' } })
    expect(context.settle).not.toHaveBeenCalled()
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
