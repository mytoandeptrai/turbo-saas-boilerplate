export const CREDIT_REPOSITORY = Symbol('CREDIT_REPOSITORY')

export interface CreditLedgerEntry {
  id: string
  accountId: string
  kind: string
  amount: number
  reference: string
  createdAt: Date
}

export interface CreditAccountWithLedger {
  id: string
  businessId: string
  payer: string
  balance: number
  updatedAt: Date
  ledger: CreditLedgerEntry[]
}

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
