import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpBusiness, MpProduct } from '@workspace/database'
import { ILike, In } from 'typeorm'

import { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'
import { toSkipTake } from '@/shared-kernel/application/pagination'
import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'

import type {
  BusinessFilter,
  BusinessListing,
  BusinessRepository,
} from '@/modules/merchant/application/ports/business.repository.port'
import type { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { JsonValue } from '@workspace/database'
import type { FindManyOptions } from 'typeorm'

@Injectable()
export class BusinessRepositoryImpl implements BusinessRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #businesses() {
    return this.txHost.tx.getRepository(MpBusiness)
  }

  async findById(id: string): Promise<Business | null> {
    const row = await this.#businesses.findOneBy({ id })
    return row ? this.#toDomain(row) : null
  }

  async findByIdForUpdate(id: string): Promise<Business | null> {
    const row = await this.#businesses.findOne({
      where: { id },
      lock: { mode: 'pessimistic_write' },
    })
    return row ? this.#toDomain(row) : null
  }

  async findByIds(ids: string[]): Promise<Business[]> {
    if (ids.length === 0) return []
    const rows = await this.#businesses.findBy({ id: In(ids) })
    return rows.map((row) => this.#toDomain(row))
  }

  async findBySlug(slug: string): Promise<Business | null> {
    const row = await this.#businesses.findOneBy({ slug })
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
    return {
      where: {
        ownerId: filter.ownerId,
        status: filter.status,
        ...(filter.q ? { name: ILike(`%${escapeLike(filter.q)}%`) } : {}),
      },
      // The id breaks ties so pages never overlap
      order: { isCompany: 'DESC', name: 'ASC', id: 'ASC' },
    }
  }

  async findListingBySlug(slug: string): Promise<BusinessListing | null> {
    const row = await this.#businesses.findOneBy({ slug })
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
    }
    await this.#businesses
      .createQueryBuilder()
      .insert()
      .values({
        ...mutable,
        id: business.id,
        ownerId: business.ownerId,
        signetBusinessId: business.signetBusinessId,
        merchantId: business.merchantId,
        slug: business.slug,
        isCompany: business.isCompany,
        createdAt: business.createdAt,
      })
      .orUpdate(
        ['name', 'description', 'category', 'status', 'smart_accounts', 'updated_at'],
        ['id'],
      )
      .execute()
  }

  /** Read-model projection: the catalog size is counted through the foreign key */
  async #withProductCount(rows: MpBusiness[]): Promise<BusinessListing[]> {
    if (rows.length === 0) return []
    const counts = await this.txHost.tx
      .getRepository(MpProduct)
      .createQueryBuilder('product')
      .select('product.businessId', 'businessId')
      .addSelect('COUNT(*)::int', 'count')
      .where('product.businessId IN (:...ids)', { ids: rows.map((row) => row.id) })
      .groupBy('product.businessId')
      .getRawMany<{ businessId: string; count: number }>()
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
      name: row.name,
      slug: row.slug,
      description: row.description,
      category: row.category,
      isCompany: row.isCompany,
      status: row.status as BusinessStatus,
      smartAccounts: row.smartAccounts as Record<string, string>,
      createdAt: row.createdAt,
    })
  }
}
