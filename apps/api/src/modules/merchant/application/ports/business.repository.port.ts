import type { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'

export const BUSINESS_REPOSITORY = Symbol('BUSINESS_REPOSITORY')

export interface BusinessFilter {
  ownerId?: string
  /** Businesses the user owns or that belong to the user's merchant */
  managedBy?: { userId: string; merchantId: string | null }
  status?: string
  /** Case-insensitive match on the name */
  q?: string
}

/** Listing read model: the business with the size of its catalog */
export interface HiddenProducts {
  excludeTypes: string[]
  excludeSources: string[]
}

export interface BusinessListing {
  business: Business
  productCount: number
}

export interface BusinessRepository {
  findById(id: string): Promise<Business | null>
  /** Locks the row until the surrounding transaction ends, so concurrent edits cannot overwrite each other */
  findByIdForUpdate(id: string): Promise<Business | null>
  findByIds(ids: string[]): Promise<Business[]>
  findBySlug(slug: string): Promise<Business | null>
  findBySignetBusinessId(signetBusinessId: string): Promise<Business | null>
  /** The one business of a merchant that holds a Signet key, locked for the transaction */
  findConnectedForUpdate(merchantId: string): Promise<Business | null>
  /** `hidden` leaves products of switched-off features out of the product count */
  findConnected(merchantId: string, hidden?: HiddenProducts): Promise<BusinessListing | null>
  /** Operator first, then by name */
  list(filter: BusinessFilter): Promise<BusinessListing[]>
  /** Same order as `list` */
  listPage(filter: BusinessFilter, request: PageRequest): Promise<Page<BusinessListing>>
  findListingBySlug(slug: string): Promise<BusinessListing | null>
  save(business: Business): Promise<void>
}
