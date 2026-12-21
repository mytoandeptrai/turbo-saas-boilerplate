import { randomBytes } from 'node:crypto'

import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { GATEWAY_PATH } from '@/modules/marketplace/application/mappers'
import { DATA_SOURCE_PORT } from '@/modules/marketplace/application/ports/data-source.port'
import { FACILITATOR_PORT } from '@/modules/marketplace/application/ports/facilitator.port'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import { accountCreditCall, accountSale } from '@/modules/marketplace/domain/accounting'
import {
  DuplicateTransactionError,
  InsufficientCreditsError,
} from '@/modules/marketplace/domain/errors'
import { CACHE_PORT } from '@/shared-kernel/application/ports/cache.port'

import type { DataSourcePort } from '@/modules/marketplace/application/ports/data-source.port'
import type {
  FacilitatorPort,
  PaymentScheme,
  SignedPayment,
} from '@/modules/marketplace/application/ports/facilitator.port'
import type {
  MarketplaceRepository,
  NewTransaction,
  ProductWithRelations,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { DataSource, SaleAccounting } from '@/modules/marketplace/domain/accounting'
import type { CachePort } from '@/shared-kernel/application/ports/cache.port'

export const X402_VERSION = 1
const AUTHORIZATION_TTL_SECONDS = 60
const REPLAY_TTL_SECONDS = 24 * 60 * 60

export interface PaymentRequirement {
  scheme: PaymentScheme
  network: string
  /** Base units for `exact`, credit count for `credit` */
  maxAmountRequired: string
  asset: string
  payTo: string
  resource: string
  description: string
  mimeType: string
  maxTimeoutSeconds: number
  extra: { productId: string; businessId: string; decimals: number }
}

export interface Receipt {
  success: true
  bizTxId: string
  scheme: PaymentScheme
  network: string
  payer: string
  amount: string
  creditsUsed: number
  txHash: string | null
  cache: 'HIT' | 'MISS'
  replayed: boolean
}

export type GatewayResult =
  | {
      kind: 'payment_required'
      body: { x402Version: number; error: string; accepts: PaymentRequirement[] }
    }
  | { kind: 'ok'; data: unknown; receipt: Receipt }

export interface GatewayCall {
  slug: string
  paymentHeader?: string
  idempotencyKey?: string
  query: Record<string, string>
}

interface CachedData {
  payload: unknown
}

@Injectable()
export class GatewayService {
  constructor(
    @Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    @Inject(DATA_SOURCE_PORT) private readonly dataSource: DataSourcePort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  /** Sandbox agent wallet: signs a payment authorization for a product */
  async sign(input: { slug: string; scheme: PaymentScheme; payer: string }) {
    const product = await this.#findSellable(input.slug)
    if (input.scheme === 'credit' && !product.credits) {
      throw new BadRequestException('This product cannot be paid with credits')
    }
    const payment = this.facilitator.sign({
      scheme: input.scheme,
      network: product.network,
      from: input.payer,
      to: product.payTo,
      value: input.scheme === 'credit' ? String(product.credits) : product.price.toString(),
      resource: product.slug,
      nonce: `0x${randomBytes(16).toString('hex')}`,
      validBefore: Math.floor(Date.now() / 1000) + AUTHORIZATION_TTL_SECONDS,
    })
    const envelope = { x402Version: X402_VERSION, ...payment }
    return {
      header: Buffer.from(JSON.stringify(envelope)).toString('base64'),
      payment: envelope,
    }
  }

  async call(call: GatewayCall): Promise<GatewayResult> {
    const product = await this.#findSellable(call.slug)
    const challenge = (error: string): GatewayResult => ({
      kind: 'payment_required',
      body: { x402Version: X402_VERSION, error, accepts: this.#requirements(product) },
    })

    if (!call.paymentHeader) return challenge('X-PAYMENT header is required')

    const payment = this.#decode(call.paymentHeader)
    if (!payment) return challenge('malformed_payment')

    const invalid = await this.#validate(product, payment)
    if (invalid) return challenge(invalid)

    const idempotencyKey = call.idempotencyKey?.trim() || payment.nonce
    const previous = await this.repository.findTransactionByIdempotencyKey(idempotencyKey)
    if (previous) {
      if (previous.productId !== product.id || previous.payer !== payment.from) {
        throw new ConflictException('Idempotency-Key was already used for another request')
      }
      const stored = await this.cache.get<CachedData>(`mp:replay:${idempotencyKey}`)
      return {
        kind: 'ok',
        data: stored ? stored.payload : (await this.#load(product, call.query)).payload,
        receipt: {
          success: true,
          bizTxId: previous.bizTxId,
          scheme: previous.kind === 'credit_call' ? 'credit' : 'exact',
          network: product.network,
          payer: previous.payer,
          amount: previous.amount.toString(),
          creditsUsed: previous.creditsUsed,
          txHash: previous.txHash,
          cache: previous.cacheHit ? 'HIT' : 'MISS',
          replayed: true,
        },
      }
    }

    const credits = payment.scheme === 'credit' ? (product.credits ?? 0) : 0
    if (credits > 0) {
      const balance = await this.repository.getCreditBalance(product.businessId, payment.from)
      if (balance < credits) return challenge('insufficient_credits')
    }

    const base = {
      bizTxId: `x402-${payment.nonce}`,
      businessId: product.businessId,
      productId: product.id,
      orderId: null,
      kind: credits > 0 ? ('credit_call' as const) : ('api_call' as const),
      source: product.source,
      payer: payment.from,
      payTo: product.payTo,
    }
    const unpaid = (status: 'not_charged' | 'failed', failureReason: string): NewTransaction => ({
      ...base,
      // Failed attempts must not burn the key or the nonce: the agent may retry
      bizTxId: `${base.bizTxId}:${status}`,
      idempotencyKey: `${idempotencyKey}:${status}:${payment.nonce}`,
      amount: 0n,
      creditsUsed: 0,
      revenue: 0n,
      signetFee: 0n,
      status,
      cacheHit: false,
      txHash: null,
      failureReason,
      costs: [],
    })

    // Deliver first, charge after: a failed upstream never costs the agent
    let loaded: { payload: unknown; cacheHit: boolean }
    try {
      loaded = await this.#load(product, call.query)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'upstream_error'
      await this.#recordQuietly(unpaid('not_charged', reason))
      throw new BadGatewayException(`${reason}. The payment was not settled.`)
    }

    let txHash: string | null = null
    if (credits === 0) {
      const settlement = await this.facilitator.settle(payment)
      if (!settlement.success) {
        await this.#recordQuietly(unpaid('failed', settlement.errorReason ?? 'settlement_failed'))
        return challenge(settlement.errorReason ?? 'settlement_failed')
      }
      txHash = settlement.txHash ?? null
    }

    const amount = credits > 0 ? 0n : product.price
    const accounting = await this.#account(product, loaded.cacheHit, credits > 0)
    try {
      await this.repository.recordTransaction({
        ...base,
        idempotencyKey,
        amount,
        creditsUsed: credits,
        revenue: accounting.revenue,
        signetFee: accounting.signetFee,
        status: 'settled',
        cacheHit: loaded.cacheHit,
        txHash,
        failureReason: null,
        costs: accounting.costs.map((cost) => ({
          kind: cost.kind,
          amount: cost.amount,
          providerId:
            cost.kind === 'provider_share' ? (product.apiSource?.providerId ?? null) : null,
        })),
        creditDelta: credits > 0 ? -credits : undefined,
      })
    } catch (error) {
      if (error instanceof DuplicateTransactionError) {
        throw new ConflictException('This payment authorization was already used')
      }
      if (error instanceof InsufficientCreditsError) return challenge('insufficient_credits')
      throw error
    }

    await this.cache.set<CachedData>(
      `mp:replay:${idempotencyKey}`,
      { payload: loaded.payload },
      REPLAY_TTL_SECONDS,
    )

    return {
      kind: 'ok',
      data: loaded.payload,
      receipt: {
        success: true,
        bizTxId: base.bizTxId,
        scheme: payment.scheme,
        network: product.network,
        payer: payment.from,
        amount: amount.toString(),
        creditsUsed: credits,
        txHash,
        cache: loaded.cacheHit ? 'HIT' : 'MISS',
        replayed: false,
      },
    }
  }

  async #findSellable(slug: string): Promise<ProductWithRelations> {
    const product = await this.repository.findProductBySlug(slug)
    if (
      !product ||
      product.productType !== 'api' ||
      product.status !== 'active' ||
      product.business.status !== 'active'
    ) {
      throw new NotFoundException('API product not found')
    }
    return product
  }

  #requirements(product: ProductWithRelations): PaymentRequirement[] {
    const common = {
      network: product.network,
      payTo: product.payTo,
      resource: `${GATEWAY_PATH}/${product.slug}`,
      description: product.name,
      mimeType: 'application/json',
      maxTimeoutSeconds: AUTHORIZATION_TTL_SECONDS,
      extra: {
        productId: product.slug,
        businessId: product.business.signetBusinessId,
        decimals: 6,
      },
    }
    const accepts: PaymentRequirement[] = [
      {
        ...common,
        scheme: 'exact',
        maxAmountRequired: product.price.toString(),
        asset: product.currency,
      },
    ]
    if (product.credits) {
      accepts.push({
        ...common,
        scheme: 'credit',
        maxAmountRequired: String(product.credits),
        asset: 'CREDIT',
      })
    }
    return accepts
  }

  #decode(header: string): SignedPayment | null {
    try {
      const parsed: unknown = JSON.parse(Buffer.from(header, 'base64').toString('utf8'))
      if (typeof parsed !== 'object' || parsed === null) return null
      const p = parsed as Record<string, unknown>
      const strings = ['network', 'from', 'to', 'value', 'resource', 'nonce', 'signature']
      if (strings.some((key) => typeof p[key] !== 'string' || p[key] === '')) return null
      if (p['scheme'] !== 'exact' && p['scheme'] !== 'credit') return null
      if (typeof p['validBefore'] !== 'number' || !/^\d+$/.test(p['value'] as string)) return null
      return {
        scheme: p['scheme'],
        network: p['network'] as string,
        from: p['from'] as string,
        to: p['to'] as string,
        value: p['value'] as string,
        resource: p['resource'] as string,
        nonce: p['nonce'] as string,
        validBefore: p['validBefore'],
        signature: p['signature'] as string,
      }
    } catch {
      return null
    }
  }

  async #validate(product: ProductWithRelations, payment: SignedPayment): Promise<string | null> {
    if (payment.resource !== product.slug) return 'resource_mismatch'
    if (payment.network !== product.network) return 'network_mismatch'
    if (payment.to !== product.payTo) return 'pay_to_mismatch'
    if (payment.scheme === 'credit') {
      if (!product.credits) return 'unsupported_scheme'
      if (BigInt(payment.value) < BigInt(product.credits)) return 'insufficient_amount'
    } else if (BigInt(payment.value) < product.price) {
      return 'insufficient_amount'
    }
    const verification = await this.facilitator.verify(payment)
    return verification.isValid ? null : (verification.invalidReason ?? 'invalid_payment')
  }

  async #load(
    product: ProductWithRelations,
    query: Record<string, string>,
  ): Promise<{ payload: unknown; cacheHit: boolean }> {
    const source = product.apiSource
    if (!source) throw new Error('Product has no data source')
    if (source.provider?.status === 'suspended') throw new Error('Data provider is suspended')

    // Encoded so a value containing "&" or "=" cannot collide with another query
    const parameters = new URLSearchParams(
      Object.entries(query).toSorted(([a], [b]) => a.localeCompare(b)),
    ).toString()
    const key = `mp:data:${product.slug}:${parameters}`

    if (source.cacheTtl > 0) {
      const cached = await this.cache.get<CachedData>(key)
      if (cached) return { payload: cached.payload, cacheHit: true }
    }
    const payload = await this.dataSource.fetch({
      slug: product.slug,
      source: product.source,
      upstreamUrl: source.upstreamUrl,
      timeoutMs: source.timeoutMs,
      sample: product.sample,
      query,
    })
    if (source.cacheTtl > 0) await this.cache.set<CachedData>(key, { payload }, source.cacheTtl)
    return { payload, cacheHit: false }
  }

  async #account(
    product: ProductWithRelations,
    cacheHit: boolean,
    paidWithCredits: boolean,
  ): Promise<SaleAccounting> {
    const settings = await this.repository.getSettings()
    const input = {
      isCompany: product.business.isCompany,
      source: product.source as DataSource | null,
      unitCost: product.apiSource?.unitCost ?? 0n,
      providerShareBps:
        product.apiSource?.shareBps ?? product.apiSource?.provider?.shareBps ?? null,
      cacheHit,
    }
    return paidWithCredits
      ? accountCreditCall({ ...input, listPrice: product.price }, settings)
      : accountSale({ ...input, amount: product.price }, settings)
  }

  /** Audit rows for unpaid attempts are best effort and must not mask the real error */
  async #recordQuietly(transaction: NewTransaction): Promise<void> {
    try {
      await this.repository.recordTransaction(transaction)
    } catch (error) {
      if (!(error instanceof DuplicateTransactionError)) throw error
    }
  }
}
