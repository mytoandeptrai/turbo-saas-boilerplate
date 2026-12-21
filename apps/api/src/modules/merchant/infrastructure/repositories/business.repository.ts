import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpBusiness, MpBusinessWallet, MpProduct } from '@workspace/database'
import { ILike, In } from 'typeorm'

import { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'
import { toSkipTake } from '@/shared-kernel/application/pagination'
import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'

import type {
  BusinessFilter,
  BusinessListing,
  BusinessRepository,
  HiddenProducts,
} from '@/modules/merchant/application/ports/business.repository.port'
import type { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { JsonValue } from '@workspace/database'
import type { FindManyOptions, FindOptionsWhere } from 'typeorm'

const WITH_WALLETS = { wallets: true } as const

@Injectable()
export class BusinessRepositoryImpl implements BusinessRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #businesses() {
    return this.txHost.tx.getRepository(MpBusiness)
  }

  async findById(id: string): Promise<Business | null> {
    const row = await this.#businesses.findOne({ where: { id }, relations: WITH_WALLETS })
    return row ? this.#toDomain(row) : null
  }

  async findByIdForUpdate(id: string): Promise<Business | null> {
    return this.#lock({ id })
  }

  async findByIds(ids: string[]): Promise<Business[]> {
    if (ids.length === 0) return []
    const rows = await this.#businesses.find({ where: { id: In(ids) }, relations: WITH_WALLETS })
    return rows.map((row) => this.#toDomain(row))
  }

  async findBySlug(slug: string): Promise<Business | null> {
    const row = await this.#businesses.findOne({ where: { slug }, relations: WITH_WALLETS })
    return row ? this.#toDomain(row) : null
  }

  async findBySignetBusinessId(signetBusinessId: string): Promise<Business | null> {
    const row = await this.#businesses.findOne({
      where: { signetBusinessId },
      relations: WITH_WALLETS,
    })
    return row ? this.#toDomain(row) : null
  }

  findConnectedForUpdate(merchantId: string): Promise<Business | null> {
    return this.#lock({ merchantId, connected: true })
  }

  async findConnected(
    merchantId: string,
    hidden?: HiddenProducts,
  ): Promise<BusinessListing | null> {
    const row = await this.#businesses.findOne({
      where: { merchantId, connected: true },
      relations: WITH_WALLETS,
    })
    if (!row) return null
    const [listing] = await this.#withProductCount([row], hidden)
    return listing ?? null
  }

  /** The lock is taken on the business row alone; the wallets are read after it */
  async #lock(where: FindOptionsWhere<MpBusiness>): Promise<Business | null> {
    const locked = await this.#businesses.findOne({ where, lock: { mode: 'pessimistic_write' } })
    if (!locked) return null
    const row = await this.#businesses.findOne({
      where: { id: locked.id },
      relations: WITH_WALLETS,
    })
    return row ? this.#toDomain(row) : null
  }

  async list(filter: BusinessFilter): Promise<BusinessListing[]> {
    const rows = await this.#businesses.find(this.#listOptions(filter))
    return this.#withProductCount(rows)
  }

  async listPage(filter: BusinessFilter, request: PageRequest): Promise<Page<BusinessListing>> {
    const [rows, total] = await this.#businesses.findAndCount({
      ...this.#listOptions(filter),
      ...toSkipTake(request),
    })
    return { items: await this.#withProductCount(rows), total }
  }

  #listOptions(filter: BusinessFilter): FindManyOptions<MpBusiness> {
    const base: FindOptionsWhere<MpBusiness> = {
      ownerId: filter.ownerId,
      status: filter.status,
      ...(filter.q ? { name: ILike(`%${escapeLike(filter.q)}%`) } : {}),
    }
    const { managedBy } = filter
    return {
      where: managedBy
        ? [
            { ...base, ownerId: managedBy.userId },
            ...(managedBy.merchantId ? [{ ...base, merchantId: managedBy.merchantId }] : []),
          ]
        : base,
      relations: WITH_WALLETS,
      // The id breaks ties so pages never overlap
      order: { isCompany: 'DESC', name: 'ASC', id: 'ASC' },
    }
  }

  async findListingBySlug(slug: string): Promise<BusinessListing | null> {
    const row = await this.#businesses.findOne({ where: { slug }, relations: WITH_WALLETS })
    if (!row) return null
    const [listing] = await this.#withProductCount([row])
    return listing ?? null
  }

  async save(business: Business): Promise<void> {
    const mutable = {
      name: business.name,
      description: business.description,
      category: business.category,
      status: business.status,
      smartAccounts: business.smartAccounts as JsonValue,
      apiKeyEnc: business.apiKeyEnc,
      apiKeyLast4: business.apiKeyLast4,
      connected: business.isConnected,
    }
    await this.txHost.withTransaction(async () => {
      await this.#upsert(business, mutable)
      const wallets = this.txHost.tx.getRepository(MpBusinessWallet)
      await wallets.delete({ businessId: business.id })
      if (business.wallets.length > 0) {
        await wallets.insert(
          business.wallets.map((wallet) => ({ ...wallet, businessId: business.id })),
        )
      }
    })
  }

  async #upsert(business: Business, mutable: Partial<MpBusiness>): Promise<void> {
    await this.#businesses
      .createQueryBuilder()
      .insert()
      .values({
        ...mutable,
        id: business.id,
        ownerId: business.ownerId,
        signetBusinessId: business.signetBusinessId,
        merchantId: business.merchantId,
        signetMerchantId: business.signetMerchantId,
        slug: business.slug,
        isCompany: business.isCompany,
        createdAt: business.createdAt,
      })
      .orUpdate(
        [
          'name',
          'description',
          'category',
          'status',
          'smart_accounts',
          'api_key_enc',
          'api_key_last4',
          'connected',
          'updated_at',
        ],
        ['id'],
      )
      .execute()
  }

  /** Read-model projection: the catalog size is counted through the foreign key */
  async #withProductCount(rows: MpBusiness[], hidden?: HiddenProducts): Promise<BusinessListing[]> {
    if (rows.length === 0) return []
    const query = this.txHost.tx
      .getRepository(MpProduct)
      .createQueryBuilder('product')
      .select('product.businessId', 'businessId')
      .addSelect('COUNT(*)::int', 'count')
      .where('product.businessId IN (:...ids)', { ids: rows.map((row) => row.id) })
      .groupBy('product.businessId')
    if (hidden?.excludeTypes.length) {
      query.andWhere('product.productType NOT IN (:...types)', { types: hidden.excludeTypes })
    }
    if (hidden?.excludeSources.length) {
      query.andWhere('(product.source IS NULL OR product.source NOT IN (:...sources))', {
        sources: hidden.excludeSources,
      })
    }
    const counts = await query.getRawMany<{ businessId: string; count: number }>()
    const byBusiness = new Map(counts.map((row) => [row.businessId, row.count]))
    return rows.map((row) => ({
      business: this.#toDomain(row),
      productCount: byBusiness.get(row.id) ?? 0,
    }))
  }

  #toDomain(row: MpBusiness): Business {
    return Business.reconstitute({
      id: row.id,
      ownerId: row.ownerId,
      signetBusinessId: row.signetBusinessId,
      merchantId: row.merchantId,
      signetMerchantId: row.signetMerchantId,
      name: row.name,
      slug: row.slug,
      description: row.description,
      category: row.category,
      isCompany: row.isCompany,
      status: row.status as BusinessStatus,
      smartAccounts: row.smartAccounts as Record<string, string>,
      wallets: (row.wallets ?? [])
        .toSorted(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() || a.address.localeCompare(b.address),
        )
        .map(({ network, address }) => ({ network, address })),
      apiKeyEnc: row.apiKeyEnc,
      apiKeyLast4: row.apiKeyLast4,
      connected: row.connected,
      createdAt: row.createdAt,
    })
  }
}
