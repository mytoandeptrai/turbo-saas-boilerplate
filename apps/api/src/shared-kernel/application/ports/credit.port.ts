export const CREDIT_PORT = Symbol('CREDIT_PORT')

export class InsufficientCreditsError extends Error {
  constructor() {
    super('Insufficient credits')
  }
}

/** Prepaid credits a payer holds with one merchant */
export interface CreditPort {
  balanceOf(businessId: string, payer: string): Promise<number>
  /**
   * Spends credits; concurrent calls cannot overdraw the balance.
   * @throws InsufficientCreditsError
   */
  debit(spend: {
    businessId: string
    payer: string
    credits: number
    /** Ledger transaction the spend belongs to */
    reference: string
  }): Promise<void>
}
