export const FACILITATOR_PORT = Symbol('FACILITATOR_PORT')

export type PaymentScheme = 'exact' | 'credit'

/** Authorization signed by the agent's Signet session key */
export interface PaymentAuthorization {
  scheme: PaymentScheme
  network: string
  from: string
  to: string
  /** Base units for `exact`, credit count for `credit` */
  value: string
  /** Product the authorization is scoped to */
  resource: string
  nonce: string
  /** Unix seconds */
  validBefore: number
}

export interface SignedPayment extends PaymentAuthorization {
  signature: string
}

export interface VerifyResult {
  isValid: boolean
  invalidReason?: string
}

export interface SettleResult {
  success: boolean
  txHash?: string
  errorReason?: string
}

/**
 * Signet facilitator: verifies signed payments and settles them on-chain.
 * `sign` stands in for the agent wallet (Signet session key) in the sandbox.
 */
export interface FacilitatorPort {
  /** Wallet (Signet smart account) that pays on behalf of a signed-in user */
  walletOf(userId: string): string
  sign(authorization: PaymentAuthorization): SignedPayment
  verify(payment: SignedPayment): Promise<VerifyResult>
  settle(payment: SignedPayment): Promise<SettleResult>
  /** Direct transfer used by the web checkout (order payment, credit top-up) */
  transfer(input: {
    from: string
    to: string
    value: bigint
    network: string
  }): Promise<SettleResult>
}
