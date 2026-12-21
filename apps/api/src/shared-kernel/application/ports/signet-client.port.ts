export const SIGNET_CLIENT = Symbol('SIGNET_CLIENT')

/** Phase 1 settles on Base only */
export type SignetNetwork = 'base'

export interface SignetWallet {
  network: SignetNetwork
  address: string
}

export interface SignetBusiness {
  merchantId: string
  businessId: string
  businessName: string
  wallets: SignetWallet[]
}

export interface SignetPaymentInput {
  /** Decoded X-PAYMENT payload, passed through untouched */
  payment: unknown
  payTo: string
  /** Base units */
  amount: bigint
  network: SignetNetwork
}

export interface SignetVerification {
  isValid: boolean
  reason?: string
  payer?: string
}

export interface SignetSettlement {
  success: boolean
  txHash?: string
  reason?: string
}

export class InvalidSignetApiKeyError extends Error {
  constructor() {
    super('Invalid Signet API key')
  }
}

/** The only door to Signet: every call goes through this interface */
export interface SignetClient {
  /** @throws InvalidSignetApiKeyError */
  getBusinessByApiKey(apiKey: string): Promise<SignetBusiness>
  verify(input: SignetPaymentInput): Promise<SignetVerification>
  settle(input: SignetPaymentInput): Promise<SignetSettlement>
}

/** Mock client only: a payment from this payer fails verification */
export const MOCK_VERIFY_FAIL_PAYER = '0x000000000000000000000000000000000000dead'
/** Mock client only: a payment from this payer verifies but fails settlement */
export const MOCK_SETTLE_FAIL_PAYER = '0x000000000000000000000000000000000000beef'
