import type { MpCreditAccount, MpCreditLedger } from '@workspace/database'

export const CREDIT_REPOSITORY = Symbol('CREDIT_REPOSITORY')

export type CreditAccountWithLedger = MpCreditAccount & { ledger: MpCreditLedger[] }

export interface CreditMovement {
  businessId: string
  payer: string
  credits: number
  reference: string
}

export interface CreditRepository {
  /** Accounts of a payer with their latest ledger entries, most recently used first */
  listAccounts(payer: string): Promise<CreditAccountWithLedger[]>
  getBalance(businessId: string, payer: string): Promise<number>
  /** Opens the account on first deposit */
  deposit(movement: CreditMovement): Promise<void>
  /** Guarded decrement; false when the balance is too low */
  withdraw(movement: CreditMovement): Promise<boolean>
}
