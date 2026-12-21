import { createHash } from 'node:crypto'

import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common'

import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'

import type { MarketplaceRepository } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { MpBusiness } from '@workspace/database'

export interface CurrentUser {
  id: string
  email: string
  roles: string[]
}

/** Deterministic sandbox wallet standing in for the user's Signet smart account */
export function walletFor(seed: string): string {
  return `0x${createHash('sha256').update(seed).digest('hex').slice(0, 40)}`
}

@Injectable()
export class AccessService {
  constructor(@Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository) {}

  isAdmin(user: CurrentUser): boolean {
    return user.roles.includes('ADMIN')
  }

  /** Every business-scoped operation goes through here to prevent cross-tenant access */
  async requireBusiness(user: CurrentUser, businessId: string): Promise<MpBusiness> {
    const business = await this.repository.findBusiness(businessId)
    if (!business) throw new NotFoundException('Business not found')
    if (business.ownerId !== user.id && !this.isAdmin(user)) {
      throw new ForbiddenException('You do not manage this business')
    }
    return business
  }
}
