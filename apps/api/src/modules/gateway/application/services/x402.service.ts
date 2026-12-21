import { Injectable } from '@nestjs/common'

import { DATA_GATEWAY_PATH } from '@/shared-kernel/application/ports/catalog.port'

import type {
  PaymentScheme,
  SignedPayment,
} from '@/shared-kernel/application/ports/facilitator.port'

export const X402_VERSION = 1
export const AUTHORIZATION_TTL_SECONDS = 60
const USDC_DECIMALS = 6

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

export interface PaymentRequiredBody {
  x402Version: number
  error: string
  accepts: PaymentRequirement[]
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

/** What the gateway charges for, always read from the database */
export interface PaymentTerms {
  productId: string
  name: string
  signetBusinessId: string
  network: string
  payTo: string
  /** Base units */
  price: bigint
  asset: string
  /** Set when the product may also be paid with prepaid credits */
  credits: number | null
}

/**
 * The x402 wire format: the 402 body, the X-PAYMENT header and the receipt.
 * It knows nothing about products or Signet, so the Signet SDK can replace it.
 */
@Injectable()
export class X402Service {
  /** Body of the 402 answer: what to pay, to whom, on which network */
  challenge(error: string, terms: PaymentTerms): PaymentRequiredBody {
    const common = {
      network: terms.network,
      payTo: terms.payTo,
      resource: `${DATA_GATEWAY_PATH}/${terms.productId}`,
      description: terms.name,
      mimeType: 'application/json',
      maxTimeoutSeconds: AUTHORIZATION_TTL_SECONDS,
      extra: {
        productId: terms.productId,
        businessId: terms.signetBusinessId,
        decimals: USDC_DECIMALS,
      },
    }
    const accepts: PaymentRequirement[] = [
      {
        ...common,
        scheme: 'exact',
        maxAmountRequired: terms.price.toString(),
        asset: terms.asset,
      },
    ]
    if (terms.credits) {
      accepts.push({
        ...common,
        scheme: 'credit',
        maxAmountRequired: String(terms.credits),
        asset: 'CREDIT',
      })
    }
    return { x402Version: X402_VERSION, error, accepts }
  }

  /** Reads the X-PAYMENT header (base64 JSON); null when it is not a payment */
  decode(header: string): SignedPayment | null {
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

  /** Wraps a payment for the X-PAYMENT header */
  encode(payment: SignedPayment) {
    const envelope = { x402Version: X402_VERSION, ...payment }
    return { header: Buffer.from(JSON.stringify(envelope)).toString('base64'), payment: envelope }
  }

  /** One payment, one transaction: this reference is unique in the ledger */
  referenceOf(payment: SignedPayment): string {
    return `x402-${payment.nonce}`
  }

  /** Value of the X-PAYMENT-RESPONSE header */
  encodeReceipt(receipt: Receipt): string {
    return Buffer.from(JSON.stringify(receipt)).toString('base64')
  }
}
