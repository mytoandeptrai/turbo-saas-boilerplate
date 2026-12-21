import type { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'

export const BUSINESS_REPOSITORY = Symbol('BUSINESS_REPOSITORY')

export interface BusinessFilter {
  ownerId?: string
  status?: string
  /** Case-insensitive match on the name */
  q?: string
}

/** Listing read model: the business with the size of its catalog */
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
  /** Operator first, then by name */
  list(filter: BusinessFilter): Promise<BusinessListing[]>
  findListingBySlug(slug: string): Promise<BusinessListing | null>
  save(business: Business): Promise<void>
}
