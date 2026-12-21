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

/** An incoming transfer on a receiving wallet (SA) of the business behind an API key */
export interface SignetSaTransaction {
  txHash: string
  logIndex: number
  saAddress: string
  from: string
  /** Base units */
  amount: bigint
  asset: 'USDC'
  blockNumber: bigint
  /** ISO 8601 */
  blockTimestamp: string
}

export interface SignetSaTransactionPage {
  items: SignetSaTransaction[]
  /** Absent on the last page */
  nextCursor?: string
}

export class InvalidSignetApiKeyError extends Error {
  constructor() {
    super('Invalid Signet API key')
  }

  readonly code = 'INVALID_API_KEY'
}

/** The only door to Signet: every call goes through this interface */
export interface SignetClient {
  /** @throws InvalidSignetApiKeyError */
  getBusinessByApiKey(apiKey: string): Promise<SignetBusiness>
  verify(input: SignetPaymentInput): Promise<SignetVerification>
  settle(input: SignetPaymentInput): Promise<SignetSettlement>
  /**
   * Incoming transfers of the wallets of the business, oldest first, after `sinceCursor`.
   * @throws InvalidSignetApiKeyError when the key is wrong or was revoked
   */
  listSaTransactions(apiKey: string, sinceCursor?: string): Promise<SignetSaTransactionPage>
}

/** Mock client only: a payment from this payer fails verification */
export const MOCK_VERIFY_FAIL_PAYER = '0x000000000000000000000000000000000000dead'
/** Mock client only: a payment from this payer verifies but fails settlement */
export const MOCK_SETTLE_FAIL_PAYER = '0x000000000000000000000000000000000000beef'
