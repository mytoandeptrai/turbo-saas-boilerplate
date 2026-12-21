import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import { Business } from '@/modules/merchant/domain/aggregates/business.aggregate'

import type {
  BusinessFilter,
  BusinessListing,
  BusinessRepository,
} from '@/modules/merchant/application/ports/business.repository.port'
import type { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpBusiness } from '@workspace/database'

// Read-model projection: the catalog size is counted through the foreign key
const WITH_PRODUCT_COUNT = { _count: { select: { products: true } } } as const

type ListingRow = MpBusiness & { _count: { products: number } }

@Injectable()
export class BusinessRepositoryImpl implements BusinessRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  async findById(id: string): Promise<Business | null> {
    const row = await this.txHost.tx.mpBusiness.findUnique({ where: { id } })
    return row ? this.#toDomain(row) : null
  }

  async findByIdForUpdate(id: string): Promise<Business | null> {
    await this.txHost.tx.$queryRaw`SELECT 1 FROM mp_businesses WHERE id = ${id}::uuid FOR UPDATE`
    return this.findById(id)
  }

  async findByIds(ids: string[]): Promise<Business[]> {
    if (ids.length === 0) return []
    const rows = await this.txHost.tx.mpBusiness.findMany({ where: { id: { in: ids } } })
    return rows.map((row) => this.#toDomain(row))
  }

  async findBySlug(slug: string): Promise<Business | null> {
    const row = await this.txHost.tx.mpBusiness.findUnique({ where: { slug } })
    return row ? this.#toDomain(row) : null
  }

  async list(filter: BusinessFilter): Promise<BusinessListing[]> {
    const rows = await this.txHost.tx.mpBusiness.findMany({
      where: {
        ownerId: filter.ownerId,
        status: filter.status,
        ...(filter.q ? { name: { contains: filter.q, mode: 'insensitive' } } : {}),
      },
      include: WITH_PRODUCT_COUNT,
      orderBy: [{ isCompany: 'desc' }, { name: 'asc' }],
    })
    return rows.map((row) => this.#toListing(row))
  }

  async findListingBySlug(slug: string): Promise<BusinessListing | null> {
    const row = await this.txHost.tx.mpBusiness.findUnique({
      where: { slug },
      include: WITH_PRODUCT_COUNT,
    })
    return row ? this.#toListing(row) : null
  }

  async save(business: Business): Promise<void> {
    const mutable = {
      name: business.name,
      description: business.description,
      category: business.category,
      status: business.status,
      smartAccounts: business.smartAccounts,
    }
    await this.txHost.tx.mpBusiness.upsert({
      where: { id: business.id },
      create: {
        ...mutable,
        id: business.id,
        ownerId: business.ownerId,
        signetBusinessId: business.signetBusinessId,
        merchantId: business.merchantId,
        slug: business.slug,
        isCompany: business.isCompany,
        createdAt: business.createdAt,
      },
      update: mutable,
    })
  }

  #toListing(row: ListingRow): BusinessListing {
    return { business: this.#toDomain(row), productCount: row._count.products }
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
