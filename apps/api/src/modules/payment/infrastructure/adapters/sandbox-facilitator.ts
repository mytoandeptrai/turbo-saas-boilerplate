import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

import { Injectable } from '@nestjs/common'

import type {
  FacilitatorPort,
  PaymentAuthorization,
  SettleResult,
  SignedPayment,
  VerifyResult,
} from '@/shared-kernel/application/ports/facilitator.port'

/**
 * Sandbox stand-in for the Signet facilitator. Nothing touches a chain:
 * signatures are HMACs with a per-process key and settlements return a
 * random transaction hash.
 */
@Injectable()
export class SandboxFacilitator implements FacilitatorPort {
  readonly #key = randomBytes(32)

  /** Deterministic sandbox wallet standing in for the user's Signet smart account */
  walletOf(userId: string): string {
    return `0x${createHash('sha256').update(userId).digest('hex').slice(0, 40)}`
  }

  sign(authorization: PaymentAuthorization): SignedPayment {
    return { ...authorization, signature: this.#digest(authorization) }
  }

  verify(payment: SignedPayment): Promise<VerifyResult> {
    const expected = Buffer.from(this.#digest(payment))
    const actual = Buffer.from(String(payment.signature))
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return Promise.resolve({ isValid: false, invalidReason: 'invalid_signature' })
    }
    if (payment.validBefore * 1000 < Date.now()) {
      return Promise.resolve({ isValid: false, invalidReason: 'authorization_expired' })
    }
    return Promise.resolve({ isValid: true })
  }

  settle(): Promise<SettleResult> {
    return Promise.resolve({ success: true, txHash: this.#txHash() })
  }

  transfer(): Promise<SettleResult> {
    return Promise.resolve({ success: true, txHash: this.#txHash() })
  }

  #digest(a: PaymentAuthorization): string {
    const canonical = [
      a.scheme,
      a.network,
      a.from,
      a.to,
      a.value,
      a.resource,
      a.nonce,
      a.validBefore,
    ].join('|')
    return `0x${createHmac('sha256', this.#key).update(canonical).digest('hex')}`
  }

  #txHash(): string {
    return `0x${randomBytes(32).toString('hex')}`
  }
}
