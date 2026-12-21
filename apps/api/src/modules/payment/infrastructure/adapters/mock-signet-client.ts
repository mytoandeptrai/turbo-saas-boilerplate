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
  SignetSettlement,
  SignetVerification,
} from '@/shared-kernel/application/ports/signet-client.port'

const LATENCY_MS = 300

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
 */
@Injectable()
export class MockSignetClient implements SignetClient {
  constructor(
    private readonly wallet: Pick<FacilitatorPort, 'verify'>,
    private readonly latencyMs = LATENCY_MS,
  ) {}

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
    const txHash = createHash('sha256').update(`mock-settle:${payment.nonce}`).digest('hex')
    return { success: true, txHash: `0x${txHash}` }
  }
}
