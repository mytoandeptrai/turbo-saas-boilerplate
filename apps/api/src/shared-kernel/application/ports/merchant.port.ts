import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

export const MERCHANT_PORT = Symbol('MERCHANT_PORT')

/** What other contexts may know about a merchant business */
export interface MerchantSnapshot {
  id: string
  ownerId: string
  slug: string
  name: string
  category: string
  signetBusinessId: string
  /** The marketplace operator's own business: sells data models A / B / C */
  isCompany: boolean
  status: string
  /** Network name → smart account address that receives payments */
  smartAccounts: Record<string, string>
}

export interface MerchantPort {
  findById(id: string): Promise<MerchantSnapshot | null>
  findBySlug(slug: string): Promise<MerchantSnapshot | null>
  findByIds(ids: string[]): Promise<MerchantSnapshot[]>
  listActive(): Promise<MerchantSnapshot[]>
  /**
   * Tenant guard for business-scoped operations.
   * @throws NotFoundException | ForbiddenException
   */
  requireManagedBy(user: AuthUser, businessId: string): Promise<MerchantSnapshot>
}
