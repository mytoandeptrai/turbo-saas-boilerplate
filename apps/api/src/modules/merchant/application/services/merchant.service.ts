import { randomBytes, randomUUID } from 'node:crypto'

import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { DomainEventPublisher } from '@/app/events/domain-event-publisher'
import { BUSINESS_REPOSITORY } from '@/modules/merchant/application/ports/business.repository.port'
import { MERCHANT_ACCOUNT_REPOSITORY } from '@/modules/merchant/application/ports/merchant-account.repository.port'
import { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'
import { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'
import { OperatorSuspensionError, SmartAccountExistsError } from '@/modules/merchant/domain/errors'
import { toOptionalPageRequest } from '@/shared-kernel/application/pagination'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'
import { isAdmin } from '@/shared-kernel/infrastructure/types/auth-user'

import type {
  BusinessListing,
  BusinessRepository,
} from '@/modules/merchant/application/ports/business.repository.port'
import type { MerchantAccountRepository } from '@/modules/merchant/application/ports/merchant-account.repository.port'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type {
  MerchantPort,
  MerchantSnapshot,
} from '@/shared-kernel/application/ports/merchant.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

export const NETWORKS = ['base', 'base-sepolia'] as const
const DEFAULT_NETWORK = 'base'

export interface BusinessInput {
  name: string
  description?: string
  category?: string
}

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
    .slice(0, 48)

/** Sandbox stand-in for deploying a Signet smart account */
const newSmartAccount = () => `0x${randomBytes(20).toString('hex')}`

export const toSnapshot = (business: Business): MerchantSnapshot => ({
  id: business.id,
  merchantId: business.merchantId,
  ownerId: business.ownerId,
  slug: business.slug,
  name: business.name,
  category: business.category,
  signetBusinessId: business.signetBusinessId,
  isCompany: business.isCompany,
  status: business.status,
  smartAccounts: business.smartAccounts,
  wallets: business.wallets,
  connected: business.isConnected,
})

/** Business registration and lifecycle; also answers other contexts through MERCHANT_PORT */
@Injectable()
export class MerchantService implements MerchantPort {
  constructor(
    @Inject(BUSINESS_REPOSITORY) private readonly businesses: BusinessRepository,
    @Inject(MERCHANT_ACCOUNT_REPOSITORY) private readonly accounts: MerchantAccountRepository,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  async me(user: AuthUser) {
    const merchant = await this.accounts.findByUserId(user.id)
    return {
      email: user.email,
      wallet: this.facilitator.walletOf(user.id),
      isAdmin: isAdmin(user),
      merchant,
      businesses: await this.#listManaged(user.id, merchant?.id ?? null),
    }
  }

  #listManaged(userId: string, merchantId: string | null): Promise<BusinessListing[]> {
    return this.businesses.list({ managedBy: { userId, merchantId } })
  }

  /** Public directory: active merchants only */
  listDirectory(query: { q?: string; page?: number; pageSize?: number }) {
    return this.#listPage({ status: BusinessStatus.ACTIVE, q: query.q }, query)
  }

  async getStorefront(slug: string): Promise<BusinessListing> {
    const listing = await this.businesses.findListingBySlug(slug)
    if (!listing?.business.isActive) throw new NotFoundException('Business not found')
    return listing
  }

  async listOwned(user: AuthUser): Promise<BusinessListing[]> {
    const merchant = await this.accounts.findByUserId(user.id)
    return this.#listManaged(user.id, merchant?.id ?? null)
  }

  listAll(query: { status?: string; q?: string; page?: number; pageSize?: number }) {
    return this.#listPage({ status: query.status, q: query.q }, query)
  }

  async #listPage(
    filter: { status?: string; q?: string },
    query: { page?: number; pageSize?: number },
  ): Promise<Page<BusinessListing> & PageRequest> {
    const request = toOptionalPageRequest(query)
    const page = await this.businesses.listPage(
      { status: filter.status, q: filter.q?.trim() || undefined },
      request,
    )
    return { ...page, ...request }
  }

  /** Registers a business; it stays pending until an admin approves it */
  async register(user: AuthUser, input: BusinessInput): Promise<Business> {
    const base = slugify(input.name) || 'shop'
    const taken = await this.businesses.findBySlug(base)
    const merchant =
      (await this.accounts.findByUserId(user.id)) ??
      (await this.accounts.createFor(user.id, input.name))
    const business = Business.register({
      id: randomUUID(),
      ownerId: user.id,
      signetBusinessId: `biz_${randomUUID().replaceAll('-', '').slice(0, 16)}`,
      merchantId: merchant.id,
      signetMerchantId:
        merchant.signetMerchantId ?? `mer_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
      name: input.name,
      slug: taken ? `${base}-${randomBytes(3).toString('hex')}` : base,
      description: input.description ?? '',
      category: input.category ?? 'general',
      smartAccounts: { [DEFAULT_NETWORK]: newSmartAccount() },
    })
    return this.#save(business)
  }

  async updateProfile(
    user: AuthUser,
    businessId: string,
    input: Partial<BusinessInput>,
  ): Promise<Business> {
    return this.#mutate(businessId, user, (business) => business.updateProfile(input))
  }

  async addSmartAccount(user: AuthUser, businessId: string, network: string): Promise<Business> {
    return this.#mutate(businessId, user, (business) => {
      try {
        business.addSmartAccount(network, newSmartAccount())
      } catch (error) {
        if (error instanceof SmartAccountExistsError) throw new ConflictException(error.message)
        throw error
      }
    })
  }

  /** Admin moderation: approve, suspend or reinstate */
  async setStatus(id: string, status: 'active' | 'suspended'): Promise<Business> {
    return this.#mutate(id, null, (business) => {
      try {
        if (status === 'active') business.activate()
        else business.suspend()
      } catch (error) {
        if (error instanceof OperatorSuspensionError) throw new ConflictException(error.message)
        throw error
      }
    })
  }

  // ----- MERCHANT_PORT -----

  async findById(id: string): Promise<MerchantSnapshot | null> {
    const business = await this.businesses.findById(id)
    return business ? toSnapshot(business) : null
  }

  async findBySlug(slug: string): Promise<MerchantSnapshot | null> {
    const business = await this.businesses.findBySlug(slug)
    return business ? toSnapshot(business) : null
  }

  async findByIds(ids: string[]): Promise<MerchantSnapshot[]> {
    return (await this.businesses.findByIds([...new Set(ids)])).map(toSnapshot)
  }

  async listActive(): Promise<MerchantSnapshot[]> {
    const listings = await this.businesses.list({ status: BusinessStatus.ACTIVE })
    return listings.map((listing) => toSnapshot(listing.business))
  }

  async requireManagedBy(user: AuthUser, businessId: string): Promise<MerchantSnapshot> {
    return toSnapshot(await this.#requireManaged(user, businessId))
  }

  async requireConnected(user: AuthUser): Promise<MerchantSnapshot> {
    const merchant = await this.accounts.findByUserId(user.id)
    const listing = merchant ? await this.businesses.findConnected(merchant.id) : null
    if (!listing) throw new ConflictException('Connect a Signet business first')
    return toSnapshot(listing.business)
  }

  /** Every business-scoped operation goes through here to prevent cross-tenant access */
  async #requireManaged(user: AuthUser, businessId: string): Promise<Business> {
    const business = await this.businesses.findById(businessId)
    if (!business) throw new NotFoundException('Business not found')
    await this.#assertManages(user, business)
    return business
  }

  /** The owner, a member of the business's merchant, or a platform admin */
  async #assertManages(user: AuthUser, business: Business): Promise<void> {
    if (business.isOwnedBy(user.id) || isAdmin(user)) return
    const merchant = await this.accounts.findByUserId(user.id)
    if (merchant?.id !== business.merchantId) {
      throw new ForbiddenException('You do not manage this business')
    }
  }

  /** Loads under a row lock so a concurrent edit cannot be overwritten by a stale snapshot */
  async #mutate(
    id: string,
    actor: AuthUser | null,
    change: (business: Business) => void,
  ): Promise<Business> {
    const business = await this.unitOfWork.run(async () => {
      const locked = await this.businesses.findByIdForUpdate(id)
      if (!locked) throw new NotFoundException('Business not found')
      if (actor) await this.#assertManages(actor, locked)
      change(locked)
      await this.businesses.save(locked)
      return locked
    })
    await this.eventPublisher.publishEventsForAggregate(business)
    return business
  }

  async #save(business: Business): Promise<Business> {
    await this.businesses.save(business)
    await this.eventPublisher.publishEventsForAggregate(business)
    return business
  }
}
