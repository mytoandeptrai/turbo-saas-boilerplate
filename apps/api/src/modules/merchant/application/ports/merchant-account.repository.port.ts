export const MERCHANT_ACCOUNT_REPOSITORY = Symbol('MERCHANT_ACCOUNT_REPOSITORY')

/** The tenant a user administers */
export interface MerchantAccount {
  id: string
  name: string
  /** Null until the first Signet connection binds it */
  signetMerchantId: string | null
}

export interface MerchantAccountRepository {
  findByUserId(userId: string): Promise<MerchantAccount | null>
  /** Locks the merchant row until the surrounding transaction ends */
  findByUserIdForUpdate(userId: string): Promise<MerchantAccount | null>
  findBySignetMerchantId(signetMerchantId: string): Promise<MerchantAccount | null>
  /** Creates a merchant administered by the user */
  createFor(userId: string, name: string): Promise<MerchantAccount>
  bindSignetMerchant(id: string, signetMerchantId: string): Promise<void>
}
