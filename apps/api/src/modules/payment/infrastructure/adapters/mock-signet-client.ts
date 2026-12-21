import { createHash } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'

import { Injectable } from '@nestjs/common'

import {
  InvalidSignetApiKeyError,
  MOCK_SETTLE_FAIL_PAYER,
  MOCK_VERIFY_FAIL_PAYER,
} from '@/shared-kernel/application/ports/signet-client.port'

import type {
  FacilitatorPort,
  SignedPayment,
} from '@/shared-kernel/application/ports/facilitator.port'
import type {
  SignetBusiness,
  SignetClient,
  SignetPaymentInput,
  SignetSaTransaction,
  SignetSaTransactionPage,
  SignetSettlement,
  SignetVerification,
} from '@/shared-kernel/application/ports/signet-client.port'

const LATENCY_MS = 300
const PAGE_SIZE = 50
/** Every third settlement never shows up on the mock chain, so it ends as missing_onchain */
const DROP_EVERY = 3
const FIRST_BLOCK = 20_000_000n
const UNKNOWN_INCOMING_AMOUNT = 2_500_000n

const mockHash = (seed: string) => `0x${createHash('sha256').update(seed).digest('hex')}`

/** Fake keys: two businesses of one merchant, plus one business of another merchant */
export const MOCK_SIGNET_BUSINESSES: Record<string, SignetBusiness> = {
  sk_test_signet_data_0001: {
    merchantId: 'mer_signetdata',
    businessId: 'biz_signetdata0001',
    businessName: 'Signet Data',
    wallets: [
      { network: 'base', address: '0x1111111111111111111111111111111111111111' },
      { network: 'base', address: '0x2222222222222222222222222222222222222222' },
    ],
  },
  sk_test_signet_labs_0002: {
    merchantId: 'mer_signetdata',
    businessId: 'biz_signetlabs0002',
    businessName: 'Signet Labs',
    wallets: [{ network: 'base', address: '0x3333333333333333333333333333333333333333' }],
  },
  sk_test_other_corp_0003: {
    merchantId: 'mer_othercorp',
    businessId: 'biz_othercorp0003',
    businessName: 'Other Corp',
    wallets: [{ network: 'base', address: '0x4444444444444444444444444444444444444444' }],
  },
}

interface MockPayment {
  network: string
  from: string
  to: string
  value: bigint
  nonce: string
  validBefore: number
}

const sameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function read(payment: unknown): MockPayment | null {
  if (typeof payment !== 'object' || payment === null) return null
  const p = payment as Record<string, unknown>
  for (const key of ['network', 'from', 'to', 'value', 'nonce']) {
    if (typeof p[key] !== 'string' || p[key] === '') return null
  }
  if (typeof p['validBefore'] !== 'number' || !/^\d+$/.test(p['value'] as string)) return null
  return {
    network: p['network'] as string,
    from: p['from'] as string,
    to: p['to'] as string,
    value: BigInt(p['value'] as string),
    nonce: p['nonce'] as string,
    validBefore: p['validBefore'],
  }
}

/**
 * Stands in for Signet: no network, no chain, fake keys and wallets only.
 * A payment must carry the signature of the sandbox agent wallet and match the
 * terms it is checked against; the two special payers always fail.
 *
 * The "chain" is a list kept in memory: settlements land on it except every third one,
 * and each business gets one transfer that no marketplace sale explains.
 */
@Injectable()
export class MockSignetClient implements SignetClient {
  constructor(
    private readonly wallet: Pick<FacilitatorPort, 'verify'>,
    private readonly latencyMs = LATENCY_MS,
    private readonly pageSize = PAGE_SIZE,
  ) {}

  readonly #chain: SignetSaTransaction[] = []
  readonly #seeded = new Set<string>()
  #settlements = 0

  #append(transfer: Omit<SignetSaTransaction, 'asset' | 'blockNumber' | 'blockTimestamp'>): void {
    if (this.#chain.some((item) => item.txHash === transfer.txHash)) return
    this.#chain.push({
      ...transfer,
      asset: 'USDC',
      blockNumber: FIRST_BLOCK + BigInt(this.#chain.length),
      blockTimestamp: new Date().toISOString(),
    })
  }

  async listSaTransactions(apiKey: string, sinceCursor?: string): Promise<SignetSaTransactionPage> {
    await sleep(this.latencyMs)
    const business = MOCK_SIGNET_BUSINESSES[apiKey]
    if (!business) throw new InvalidSignetApiKeyError()
    const [first] = business.wallets
    if (first && !this.#seeded.has(business.businessId)) {
      this.#seeded.add(business.businessId)
      this.#append({
        txHash: mockHash(`mock-incoming:${business.businessId}`),
        logIndex: 0,
        saAddress: first.address,
        from: mockHash(`mock-sender:${business.businessId}`).slice(0, 42),
        amount: UNKNOWN_INCOMING_AMOUNT,
      })
    }
    // The cursor is a position on the mock chain
    const start = /^\d+$/.test(sinceCursor ?? '') ? Number(sinceCursor) : 0
    const end = Math.min(start + this.pageSize, this.#chain.length)
    const items = this.#chain
      .slice(start, end)
      .filter((item) =>
        business.wallets.some((wallet) => sameAddress(wallet.address, item.saAddress)),
      )
    return {
      items: structuredClone(items),
      ...(end < this.#chain.length ? { nextCursor: String(end) } : {}),
    }
  }

  async getBusinessByApiKey(apiKey: string): Promise<SignetBusiness> {
    await sleep(this.latencyMs)
    const business = MOCK_SIGNET_BUSINESSES[apiKey]
    if (!business) throw new InvalidSignetApiKeyError()
    return structuredClone(business)
  }

  async verify(input: SignetPaymentInput): Promise<SignetVerification> {
    await sleep(this.latencyMs)
    const payment = read(input.payment)
    if (!payment) return { isValid: false, reason: 'malformed_payment' }
    const payer = payment.from
    if (payment.network !== input.network)
      return { isValid: false, reason: 'network_mismatch', payer }
    if (!sameAddress(payment.to, input.payTo))
      return { isValid: false, reason: 'pay_to_mismatch', payer }
    if (payment.value < input.amount)
      return { isValid: false, reason: 'insufficient_amount', payer }
    if (payment.validBefore * 1000 < Date.now()) {
      return { isValid: false, reason: 'authorization_expired', payer }
    }
    if (sameAddress(payer, MOCK_VERIFY_FAIL_PAYER)) {
      return { isValid: false, reason: 'mock_verification_failed', payer }
    }
    const signature = await this.wallet.verify(input.payment as SignedPayment)
    if (!signature.isValid) return { isValid: false, reason: signature.invalidReason, payer }
    return { isValid: true, payer }
  }

  async settle(input: SignetPaymentInput): Promise<SignetSettlement> {
    await sleep(this.latencyMs)
    const payment = read(input.payment)
    if (!payment) return { success: false, reason: 'malformed_payment' }
    if (sameAddress(payment.from, MOCK_SETTLE_FAIL_PAYER)) {
      return { success: false, reason: 'mock_settlement_failed' }
    }
    // Deterministic per payment, so settling the same payment twice yields the same hash
    const txHash = mockHash(`mock-settle:${payment.nonce}`)
    this.#settlements++
    if (this.#settlements % DROP_EVERY !== 0) {
      this.#append({
        txHash,
        logIndex: 0,
        saAddress: input.payTo,
        from: payment.from,
        amount: payment.value,
      })
    }
    return { success: true, txHash }
  }
}
