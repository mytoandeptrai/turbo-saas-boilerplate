import { randomBytes, randomUUID } from 'node:crypto'

import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common'

import { FeatureFlags } from '@/app/features/feature-flags.service'
import { BUSINESS_REPOSITORY } from '@/modules/merchant/application/ports/business.repository.port'
import { MERCHANT_ACCOUNT_REPOSITORY } from '@/modules/merchant/application/ports/merchant-account.repository.port'
import { slugify } from '@/modules/merchant/application/services/merchant.service'
import { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'
import { SECRET_CIPHER } from '@/shared-kernel/application/ports/secret-cipher.port'
import {
  InvalidSignetApiKeyError,
  SIGNET_CLIENT,
} from '@/shared-kernel/application/ports/signet-client.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'

import type {
  BusinessListing,
  BusinessRepository,
} from '@/modules/merchant/application/ports/business.repository.port'
import type {
  MerchantAccount,
  MerchantAccountRepository,
} from '@/modules/merchant/application/ports/merchant-account.repository.port'
import type { SecretCipher } from '@/shared-kernel/application/ports/secret-cipher.port'
import type {
  SignetBusiness,
  SignetClient,
} from '@/shared-kernel/application/ports/signet-client.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

export interface SignetConnection {
  merchant: MerchantAccount
  /** The connected business, or null while disconnected */
  business: BusinessListing | null
}

/** Links the merchant to one Signet business at a time through its API key */
@Injectable()
export class SignetConnectionService {
  constructor(
    @Inject(BUSINESS_REPOSITORY) private readonly businesses: BusinessRepository,
    @Inject(MERCHANT_ACCOUNT_REPOSITORY) private readonly accounts: MerchantAccountRepository,
    @Inject(SIGNET_CLIENT) private readonly signet: SignetClient,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    private readonly features: FeatureFlags,
  ) {}

  async status(user: AuthUser): Promise<SignetConnection> {
    const merchant = await this.#requireMerchant(user)
    // Counts what the products page lists
    const business = await this.businesses.findConnected(
      merchant.id,
      this.features.hiddenProducts(),
    )
    return { merchant, business }
  }

  async connect(user: AuthUser, apiKey: string): Promise<SignetConnection> {
    const key = apiKey.trim()
    const signetBusiness = await this.#lookup(key)

    await this.unitOfWork.run(async () => {
      // The merchant row is the lock: two connects of one merchant run one after the other
      const merchant = await this.accounts.findByUserIdForUpdate(user.id)
      if (!merchant) throw new ForbiddenException('Your account is not linked to a merchant')

      if (merchant.signetMerchantId === null) {
        const holder = await this.accounts.findBySignetMerchantId(signetBusiness.merchantId)
        if (holder) throw new ConflictException('API key belongs to another merchant')
        await this.accounts.bindSignetMerchant(merchant.id, signetBusiness.merchantId)
      } else if (merchant.signetMerchantId !== signetBusiness.merchantId) {
        throw new ConflictException('API key belongs to another merchant')
      }

      const current = await this.businesses.findConnectedForUpdate(merchant.id)
      if (current && current.signetBusinessId !== signetBusiness.businessId) {
        throw new ConflictException(
          `Disconnect "${current.name}" before connecting another business`,
        )
      }

      const business = current ?? (await this.#findOrLink(user, merchant, signetBusiness))
      business.connect({
        apiKeyEnc: this.cipher.encrypt(key),
        apiKeyLast4: key.slice(-4),
        name: signetBusiness.businessName,
        wallets: signetBusiness.wallets,
      })
      await this.businesses.save(business)
    })
    return this.status(user)
  }

  /** The business keeps its products, history and key: the SA sync still reads with it */
  async disconnect(user: AuthUser): Promise<SignetConnection> {
    await this.unitOfWork.run(async () => {
      const merchant = await this.accounts.findByUserIdForUpdate(user.id)
      if (!merchant) throw new ForbiddenException('Your account is not linked to a merchant')
      const current = await this.businesses.findConnectedForUpdate(merchant.id)
      if (!current) return
      current.disconnect()
      await this.businesses.save(current)
    })
    return this.status(user)
  }

  async #lookup(apiKey: string): Promise<SignetBusiness> {
    try {
      return await this.signet.getBusinessByApiKey(apiKey)
    } catch (error) {
      if (error instanceof InvalidSignetApiKeyError) {
        throw new UnprocessableEntityException(error.message)
      }
      throw error
    }
  }

  async #findOrLink(
    user: AuthUser,
    merchant: MerchantAccount,
    signetBusiness: SignetBusiness,
  ): Promise<Business> {
    const existing = await this.businesses.findBySignetBusinessId(signetBusiness.businessId)
    if (existing) {
      if (existing.merchantId !== merchant.id) {
        throw new ConflictException('API key belongs to another merchant')
      }
      return existing
    }
    const base = slugify(signetBusiness.businessName) || 'business'
    const taken = await this.businesses.findBySlug(base)
    return Business.link({
      id: randomUUID(),
      ownerId: user.id,
      signetBusinessId: signetBusiness.businessId,
      merchantId: merchant.id,
      signetMerchantId: signetBusiness.merchantId,
      name: signetBusiness.businessName,
      slug: taken ? `${base}-${randomBytes(3).toString('hex')}` : base,
      description: '',
      category: 'data',
      smartAccounts: {},
      // Phase 1 has a single merchant: the company itself, which keeps the full sale amount
      isCompany: true,
    })
  }

  async #requireMerchant(user: AuthUser): Promise<MerchantAccount> {
    const merchant = await this.accounts.findByUserId(user.id)
    if (!merchant) throw new ForbiddenException('Your account is not linked to a merchant')
    return merchant
  }
}
