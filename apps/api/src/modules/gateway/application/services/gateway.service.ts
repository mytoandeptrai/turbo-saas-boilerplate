import { createHash, randomBytes } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { FeatureFlags } from '@/app/features/feature-flags.service'
import { DATA_SOURCE_PORT } from '@/modules/gateway/application/ports/data-source.port'
import {
  AUTHORIZATION_TTL_SECONDS,
  X402Service,
} from '@/modules/gateway/application/services/x402.service'
import { CACHE_PORT } from '@/shared-kernel/application/ports/cache.port'
import { CATALOG_PORT, DATA_GATEWAY_PATH } from '@/shared-kernel/application/ports/catalog.port'
import {
  CREDIT_PORT,
  InsufficientCreditsError,
} from '@/shared-kernel/application/ports/credit.port'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import {
  DuplicateTransactionError,
  LEDGER_PORT,
} from '@/shared-kernel/application/ports/ledger.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SECRET_CIPHER } from '@/shared-kernel/application/ports/secret-cipher.port'
import {
  MOCK_SETTLE_FAIL_PAYER,
  MOCK_VERIFY_FAIL_PAYER,
  SIGNET_CLIENT,
} from '@/shared-kernel/application/ports/signet-client.port'
import { SOURCING_PORT } from '@/shared-kernel/application/ports/sourcing.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'
import { resolveUpstreamUrl } from '@/shared-kernel/domain/value-objects/upstream-url'

import type { Env } from '@/app/config/env.schema'
import type { DataSourcePort } from '@/modules/gateway/application/ports/data-source.port'
import type {
  PaymentRequiredBody,
  PaymentTerms,
  Receipt,
} from '@/modules/gateway/application/services/x402.service'
import type { CachePort } from '@/shared-kernel/application/ports/cache.port'
import type { CatalogPort, ProductSnapshot } from '@/shared-kernel/application/ports/catalog.port'
import type { CreditPort } from '@/shared-kernel/application/ports/credit.port'
import type {
  FacilitatorPort,
  PaymentScheme,
  SignedPayment,
} from '@/shared-kernel/application/ports/facilitator.port'
import type { LedgerPort } from '@/shared-kernel/application/ports/ledger.port'
import type {
  MerchantPort,
  MerchantSnapshot,
} from '@/shared-kernel/application/ports/merchant.port'
import type { SecretCipher } from '@/shared-kernel/application/ports/secret-cipher.port'
import type {
  SignetClient,
  SignetNetwork,
} from '@/shared-kernel/application/ports/signet-client.port'
import type {
  ProviderSnapshot,
  SourcingPort,
} from '@/shared-kernel/application/ports/sourcing.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

const REPLAY_TTL_SECONDS = 24 * 60 * 60
/** Phase 1: a paid call waits at most this long for the upstream */
const UPSTREAM_TIMEOUT_MS = 10_000

export type GatewayResult =
  | {
      kind: 'payment_required'
      body: PaymentRequiredBody
    }
  | { kind: 'ok'; data: unknown; receipt: Receipt }

export interface GatewayCall {
  slug: string
  /** Path value of a dynamic product */
  value?: string
  paymentHeader?: string
  idempotencyKey?: string
  query: Record<string, string>
}

interface CachedData {
  payload: unknown
}

/** An API product that can be called right now, with its seller and data provider */
interface Sellable {
  product: ProductSnapshot
  seller: MerchantSnapshot
  provider: ProviderSnapshot | null
}

@Injectable()
export class GatewayService {
  constructor(
    @Inject(CATALOG_PORT) private readonly catalog: CatalogPort,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(SOURCING_PORT) private readonly sourcing: SourcingPort,
    @Inject(CREDIT_PORT) private readonly credits: CreditPort,
    @Inject(LEDGER_PORT) private readonly ledger: LedgerPort,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    @Inject(DATA_SOURCE_PORT) private readonly dataSource: DataSourcePort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(SIGNET_CLIENT) private readonly signet: SignetClient,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(ConfigService) private readonly config: ConfigService<Env, true>,
    private readonly x402: X402Service,
    private readonly features: FeatureFlags,
  ) {}

  /** Sandbox agent wallet: signs a payment authorization for a product */
  async sign(input: { slug: string; scheme: PaymentScheme; payer: string }) {
    const { product } = await this.#findSellable(input.slug)
    if (input.scheme === 'credit' && !this.#credits(product)) {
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
    return this.x402.encode(payment)
  }

  /**
   * Signs with the sandbox wallet of the signed-in user. With the mock Signet
   * client a failure can be rehearsed by signing as one of its special payers.
   */
  signFor(
    user: AuthUser,
    slug: string,
    scheme: PaymentScheme,
    simulate?: 'verify_failure' | 'settle_failure',
  ) {
    if (simulate && this.config.get('SIGNET_MODE', { infer: true }) !== 'mock') {
      throw new BadRequestException('Failures can only be simulated with the mock Signet client')
    }
    const payer =
      simulate === 'verify_failure'
        ? MOCK_VERIFY_FAIL_PAYER
        : simulate === 'settle_failure'
          ? MOCK_SETTLE_FAIL_PAYER
          : this.facilitator.walletOf(user.id)
    return this.sign({ slug, scheme, payer })
  }

  /** Credits are a Phase 2 payment method: off unless the feature is enabled */
  #credits(product: ProductSnapshot): number | null {
    return this.features.isEnabled('credits') ? product.credits : null
  }

  /** What is owed, rebuilt from the database: nothing the agent sends is trusted */
  #terms(product: ProductSnapshot, seller: MerchantSnapshot): PaymentTerms {
    return {
      productId: product.slug,
      name: product.name,
      signetBusinessId: seller.signetBusinessId,
      network: product.network,
      payTo: product.payTo,
      price: product.price,
      asset: product.currency,
      credits: this.#credits(product),
    }
  }

  async call(call: GatewayCall): Promise<GatewayResult> {
    const sellable = await this.#findSellable(call.slug)
    const { product, seller } = sellable
    const challenge = (error: string): GatewayResult => ({
      kind: 'payment_required',
      body: this.x402.challenge(error, this.#terms(product, seller)),
    })
    if (product.dynamic && !call.value) {
      throw new BadRequestException(
        `This product needs a value in the path: ${DATA_GATEWAY_PATH}/${product.slug}/<value>`,
      )
    }
    // "." and ".." would be resolved as path navigation by the upstream URL
    if (call.value === '.' || call.value === '..') {
      throw new BadRequestException('This path value is not allowed')
    }
    if (!product.dynamic && call.value !== undefined) {
      throw new NotFoundException('API product not found')
    }

    if (!call.paymentHeader) return challenge('X-PAYMENT header is required')

    const payment = this.x402.decode(call.paymentHeader)
    if (!payment) return challenge('malformed_payment')

    const invalid = await this.#validate(product, payment)
    if (invalid) return challenge(invalid)

    const reference = this.x402.referenceOf(payment)
    const idempotencyKey = call.idempotencyKey?.trim() || payment.nonce
    // The same payment sent again never settles twice, whatever idempotency key carries it
    const previous =
      (await this.ledger.findByIdempotencyKey(idempotencyKey)) ??
      (await this.ledger.findByBizTxId(reference))
    if (previous) {
      // Only a settled call has an answer to give back: an unpaid attempt is never replayed
      if (
        previous.status !== 'settled' ||
        previous.productId !== product.id ||
        previous.payer !== payment.from
      ) {
        throw new ConflictException('Idempotency-Key was already used for another request')
      }
      // The answer is stored under the key of the first call, whatever key carries the replay
      const stored = await this.cache.get<CachedData>(`mp:replay:${previous.idempotencyKey}`)
      return {
        kind: 'ok',
        data: stored ? stored.payload : (await this.#load(sellable, call)).payload,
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

    const creditsDue = payment.scheme === 'credit' ? (this.#credits(product) ?? 0) : 0
    if (creditsDue > 0) {
      const balance = await this.credits.balanceOf(product.businessId, payment.from)
      if (balance < creditsDue) return challenge('insufficient_credits')
    }

    const base = {
      bizTxId: reference,
      businessId: product.businessId,
      productId: product.id,
      productName: product.name,
      kind: creditsDue > 0 ? ('credit_call' as const) : ('api_call' as const),
      source: product.source,
      payer: payment.from,
      payTo: product.payTo,
    }
    const recordUnpaid = (status: 'not_charged' | 'failed', failureReason: string) =>
      this.ledger.recordAttempt({
        ...base,
        // Failed attempts must not burn the key or the nonce: the agent may retry
        bizTxId: `${base.bizTxId}:${status}`,
        idempotencyKey: `${idempotencyKey}:${status}:${payment.nonce}`,
        status,
        failureReason,
      })

    // Deliver first, charge after: a failed upstream never costs the agent
    let loaded: { payload: unknown; cacheHit: boolean }
    try {
      loaded = await this.#load(sellable, call)
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'upstream_error'
      await recordUnpaid('not_charged', reason)
      // The upstream detail stays in the ledger; the agent only learns it was not charged
      throw new ServiceUnavailableException(
        'The data source is unavailable. The payment was not settled.',
      )
    }

    let txHash: string | null = null
    if (creditsDue === 0) {
      const settlement = await this.signet.settle(this.#signetInput(product, payment))
      if (!settlement.success) {
        await recordUnpaid('failed', settlement.reason ?? 'settlement_failed')
        return challenge(settlement.reason ?? 'settlement_failed')
      }
      txHash = settlement.txHash ?? null
    }

    const { cacheHit } = loaded
    const settledHash = txHash
    try {
      // The credit spend and its ledger entry commit together
      await this.unitOfWork.run(async () => {
        if (creditsDue > 0) {
          await this.credits.debit({
            businessId: product.businessId,
            payer: payment.from,
            credits: creditsDue,
            reference: base.bizTxId,
          })
        }
        await this.ledger.recordSale({
          ...base,
          idempotencyKey,
          orderId: null,
          soldByOperator: seller.isCompany,
          price: product.price,
          creditsUsed: creditsDue,
          cacheHit,
          txHash: settledHash,
          sourcing: {
            unitCost: product.apiSource?.unitCost ?? 0n,
            providerId: product.apiSource?.providerId ?? null,
            providerShareBps: product.apiSource?.shareBps ?? sellable.provider?.shareBps ?? null,
          },
        })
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
        amount: (creditsDue > 0 ? 0n : product.price).toString(),
        creditsUsed: creditsDue,
        txHash,
        cache: loaded.cacheHit ? 'HIT' : 'MISS',
        replayed: false,
      },
    }
  }

  async #findSellable(slug: string): Promise<Sellable> {
    const product = await this.catalog.findBySlug(slug)
    // Products of a switched-off capability are hidden from discovery and not sold either
    const hidden = this.features.hiddenProducts().excludeSources
    if (
      !product ||
      product.productType !== 'api' ||
      product.status !== 'active' ||
      (product.source !== null && hidden.includes(product.source))
    ) {
      throw new NotFoundException('API product not found')
    }
    const providerId = product.apiSource?.providerId
    const [seller, providers] = await Promise.all([
      this.merchants.findById(product.businessId),
      providerId ? this.sourcing.findProvidersByIds([providerId]) : [],
    ])
    if (seller?.status !== 'active') throw new NotFoundException('API product not found')
    return { product, seller, provider: providers[0] ?? null }
  }

  #signetInput(product: ProductSnapshot, payment: SignedPayment) {
    return {
      payment,
      payTo: product.payTo,
      amount: product.price,
      network: product.network as SignetNetwork,
    }
  }

  async #validate(product: ProductSnapshot, payment: SignedPayment): Promise<string | null> {
    if (payment.resource !== product.slug) return 'resource_mismatch'
    if (payment.scheme === 'credit') {
      const credits = this.#credits(product)
      if (!credits) return 'unsupported_scheme'
      if (payment.network !== product.network) return 'network_mismatch'
      if (payment.to !== product.payTo) return 'pay_to_mismatch'
      if (BigInt(payment.value) < BigInt(credits)) return 'insufficient_amount'
      const verification = await this.facilitator.verify(payment)
      return verification.isValid ? null : (verification.invalidReason ?? 'invalid_payment')
    }
    // Price, recipient and network come from the product, not from the payment
    const verification = await this.signet.verify(this.#signetInput(product, payment))
    return verification.isValid ? null : (verification.reason ?? 'invalid_payment')
  }

  async #load(
    { product, provider }: Sellable,
    call: Pick<GatewayCall, 'query' | 'value'>,
  ): Promise<{ payload: unknown; cacheHit: boolean }> {
    const source = product.apiSource
    if (!source) throw new Error('Product has no data source')
    if (provider?.status === 'suspended') throw new Error('Data provider is suspended')

    // Encoded so a value containing "&" or "=" cannot collide with another query
    const parameters = new URLSearchParams(
      Object.entries(call.query).toSorted(([a], [b]) => a.localeCompare(b)),
    ).toString()
    // The listing is part of the key: a product re-listed with another owner, upstream,
    // credential or lifetime must not be served the data cached for the old one
    const upstream = createHash('sha256')
      .update(
        [product.businessId, source.upstreamUrl, source.authValueEnc ?? '', source.cacheTtl].join(
          '\n',
        ),
      )
      .digest('hex')
      .slice(0, 16)
    const key = `mp:data:${product.slug}:${upstream}:${encodeURIComponent(call.value ?? '')}:${parameters}`

    if (source.cacheTtl > 0) {
      const cached = await this.cache.get<CachedData>(key)
      if (cached) return { payload: cached.payload, cacheHit: true }
    }
    const payload = await this.dataSource.fetch({
      slug: product.slug,
      source: product.source,
      upstreamUrl: resolveUpstreamUrl(source.upstreamUrl, call.value),
      headers:
        source.authHeader && source.authValueEnc
          ? { [source.authHeader]: this.cipher.decrypt(source.authValueEnc) }
          : {},
      timeoutMs: Math.min(source.timeoutMs, UPSTREAM_TIMEOUT_MS),
      sample: product.sample,
      value: call.value,
      query: call.query,
    })
    if (source.cacheTtl > 0) await this.cache.set<CachedData>(key, { payload }, source.cacheTtl)
    return { payload, cacheHit: false }
  }
}
