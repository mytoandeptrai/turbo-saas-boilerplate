import { randomBytes, randomUUID } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import {
  toBusinessView,
  toManagedProductView,
  toOrderView,
  toProviderView,
  toTransactionView,
} from '@/modules/marketplace/application/mappers'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import { AccessService } from '@/modules/marketplace/application/services/access.service'
import { ReportService } from '@/modules/marketplace/application/services/report.service'
import { isUsdcAmount, parseUsdc } from '@/modules/marketplace/domain/money'
import { canTransition } from '@/modules/marketplace/domain/order-status'
import { parseCsv, toProductDrafts } from '@/modules/marketplace/domain/product-csv'

import type {
  MarketplaceRepository,
  NewProduct,
  ProductPatch,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'
import type { OrderStatus } from '@/modules/marketplace/domain/order-status'
import type { CsvIssue, ProductDraft } from '@/modules/marketplace/domain/product-csv'
import type { MpBusiness } from '@workspace/database'

export const NETWORKS = ['base-sepolia', 'base'] as const
const DEFAULT_NETWORK = 'base-sepolia'
const MAX_CSV_ROWS = 500

export interface BusinessInput {
  name: string
  description?: string
  category?: string
}

export interface ProductUpdate {
  name?: string
  description?: string
  category?: string
  price?: string
  status?: 'active' | 'draft'
  stock?: number
  imageUrl?: string
  credits?: number
  upstreamUrl?: string
  cacheTtl?: number
  cost?: string
  shareBps?: number
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
    .slice(0, 48)

/** Sandbox stand-in for deploying a Signet smart account */
const newSmartAccount = () => `0x${randomBytes(20).toString('hex')}`

@Injectable()
export class SellerService {
  constructor(
    @Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository,
    private readonly access: AccessService,
    private readonly reports: ReportService,
  ) {}

  async listBusinesses(user: CurrentUser) {
    const businesses = await this.repository.listBusinesses({ ownerId: user.id })
    return businesses.map(toBusinessView)
  }

  /** Registers a business; it stays pending until an admin approves it */
  async registerBusiness(user: CurrentUser, input: BusinessInput) {
    const base = slugify(input.name) || 'shop'
    const taken = await this.repository.findBusinessBySlug(base)
    const business = await this.repository.createBusiness({
      ownerId: user.id,
      signetBusinessId: `biz_${randomUUID().replaceAll('-', '').slice(0, 16)}`,
      merchantId: `mer_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
      name: input.name,
      slug: taken ? `${base}-${randomBytes(3).toString('hex')}` : base,
      description: input.description ?? '',
      category: input.category ?? 'general',
      smartAccounts: { [DEFAULT_NETWORK]: newSmartAccount() },
    })
    return toBusinessView(business)
  }

  async updateBusiness(user: CurrentUser, businessId: string, input: Partial<BusinessInput>) {
    await this.access.requireBusiness(user, businessId)
    return toBusinessView(await this.repository.updateBusiness(businessId, input))
  }

  async addSmartAccount(user: CurrentUser, businessId: string, network: string) {
    const business = await this.access.requireBusiness(user, businessId)
    const accounts = business.smartAccounts as Record<string, string>
    if (accounts[network]) {
      throw new ConflictException(`A smart account already exists on ${network}`)
    }
    return toBusinessView(
      await this.repository.updateBusiness(businessId, {
        smartAccounts: { ...accounts, [network]: newSmartAccount() },
      }),
    )
  }

  /** Providers a company merchant can attach to model B / C products */
  async listProviders(user: CurrentUser, businessId: string) {
    const business = await this.access.requireBusiness(user, businessId)
    if (!business.isCompany) return []
    const providers = await this.repository.listProviders()
    return providers.filter((provider) => provider.status === 'active').map(toProviderView)
  }

  async listProducts(
    user: CurrentUser,
    businessId: string,
    query: { q?: string; productType?: string; page?: number; pageSize?: number },
  ) {
    await this.access.requireBusiness(user, businessId)
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.repository.listProducts({
      businessId,
      q: query.q?.trim() || undefined,
      productType: query.productType,
      page,
      pageSize,
    })
    return {
      object: 'list' as const,
      data: items.map(toManagedProductView),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  async createProduct(user: CurrentUser, businessId: string, draft: ProductDraft) {
    const business = await this.#requireActive(user, businessId)
    const { product, issue } = await this.#prepare(business, draft)
    if (!product) throw new UnprocessableEntityException(issue)
    return toManagedProductView(await this.repository.createProduct(product))
  }

  /** Bulk import: valid rows are created, invalid rows are reported with their line number */
  async importCsv(user: CurrentUser, businessId: string, csv: string) {
    const business = await this.#requireActive(user, businessId)
    const records = parseCsv(csv)
    if (records.length === 0) throw new BadRequestException('The CSV file has no data rows')
    if (records.length > MAX_CSV_ROWS) {
      throw new BadRequestException(`A CSV file may contain at most ${MAX_CSV_ROWS} rows`)
    }

    const { drafts, issues } = toProductDrafts(records)
    const rowOf = new Map(
      records.map((record, index) => [(record['product_id'] ?? '').trim(), index + 2]),
    )
    const failures: CsvIssue[] = [...issues]
    const created: string[] = []

    for (const draft of drafts) {
      const { product, issue } = await this.#prepare(business, draft)
      if (product) {
        await this.repository.createProduct(product)
        created.push(draft.slug)
      } else {
        failures.push({ row: rowOf.get(draft.slug) ?? 0, message: issue })
      }
    }
    return {
      created: created.length,
      slugs: created,
      issues: failures.toSorted((a, b) => a.row - b.row),
    }
  }

  async updateProduct(user: CurrentUser, productId: string, input: ProductUpdate) {
    const product = await this.#ownProduct(user, productId)
    if (input.status && product.status === 'hidden') {
      throw new ForbiddenException('This product was hidden by the marketplace admin')
    }
    for (const amount of [input.price, input.cost]) {
      if (amount !== undefined && !isUsdcAmount(amount)) {
        throw new UnprocessableEntityException(`"${amount}" is not a valid USDC amount`)
      }
    }
    const patch: ProductPatch = {
      name: input.name,
      description: input.description,
      category: input.category,
      price: input.price === undefined ? undefined : parseUsdc(input.price),
      status: input.status,
      stock: input.stock,
      imageUrl: input.imageUrl,
      credits: input.credits,
    }
    if (product.apiSource) {
      patch.apiSource = {
        upstreamUrl: input.upstreamUrl,
        cacheTtl: input.cacheTtl,
        unitCost: input.cost === undefined ? undefined : parseUsdc(input.cost),
        shareBps: product.source === 'C' ? input.shareBps : undefined,
      }
    }
    return toManagedProductView(await this.repository.updateProduct(productId, patch))
  }

  async deleteProduct(user: CurrentUser, productId: string) {
    const product = await this.#ownProduct(user, productId)
    await this.repository.deleteProduct(product.id)
  }

  async listOrders(user: CurrentUser, businessId: string) {
    await this.access.requireBusiness(user, businessId)
    const orders = await this.repository.listOrders({ businessId })
    return orders.map(toOrderView)
  }

  /** Fulfilment steps a merchant may take: paid → shipped → completed */
  async advanceOrder(user: CurrentUser, orderId: string, to: 'shipped' | 'completed') {
    const order = await this.repository.findOrder(orderId)
    if (!order) throw new NotFoundException('Order not found')
    await this.access.requireBusiness(user, order.businessId)
    if (!canTransition(order.status as OrderStatus, to)) {
      throw new ConflictException(`An order cannot move from ${order.status} to ${to}`)
    }
    const updated = await this.repository.transitionOrder(order.id, order.status, to)
    if (!updated) throw new ConflictException('The order was changed by someone else')
    return toOrderView({ ...updated, business: order.business })
  }

  async listTransactions(user: CurrentUser, businessId: string, page = 1, pageSize = 20) {
    await this.access.requireBusiness(user, businessId)
    const { items, total } = await this.repository.listTransactions({ businessId, page, pageSize })
    return {
      object: 'list' as const,
      data: items.map(toTransactionView),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  async summary(user: CurrentUser, businessId: string, days = 30) {
    const business = await this.access.requireBusiness(user, businessId)
    return this.reports.businessSummary(business.id, business.isCompany, days)
  }

  async #requireActive(user: CurrentUser, businessId: string): Promise<MpBusiness> {
    const business = await this.access.requireBusiness(user, businessId)
    if (business.status !== 'active') {
      throw new ForbiddenException('The business must be approved before it can list products')
    }
    return business
  }

  async #ownProduct(user: CurrentUser, productId: string) {
    const product = await this.repository.findProductById(productId)
    if (!product) throw new NotFoundException('Product not found')
    await this.access.requireBusiness(user, product.businessId)
    return product
  }

  /** Applies the business rules shared by the form and the CSV import */
  async #prepare(
    business: MpBusiness,
    draft: ProductDraft,
  ): Promise<{ product: NewProduct; issue?: undefined } | { product?: undefined; issue: string }> {
    const payTo = (business.smartAccounts as Record<string, string>)[DEFAULT_NETWORK]
    if (!payTo) return { issue: `Register a smart account on ${DEFAULT_NETWORK} first` }
    if (await this.repository.findProductBySlug(draft.slug)) {
      return { issue: `product_id "${draft.slug}" is already taken` }
    }

    const product: NewProduct = {
      businessId: business.id,
      slug: draft.slug,
      productType: draft.productType,
      name: draft.name,
      description: draft.description ?? '',
      category: draft.category ?? business.category,
      price: parseUsdc(draft.price),
      network: DEFAULT_NETWORK,
      // pay_to always comes from the registered smart account, never from user input
      payTo,
      source: null,
      stock: draft.productType === 'ecommerce' ? (draft.stock ?? 0) : null,
      imageUrl: draft.imageUrl ?? null,
      credits: draft.productType === 'ecommerce' ? null : (draft.credits ?? null),
      sample: draft.productType === 'api' ? (draft.sample ?? {}) : null,
      apiSource: null,
    }
    if (draft.productType !== 'api') return { product }

    const source = draft.source ?? 'A'
    if (!business.isCompany && source !== 'A') {
      return { issue: 'Only the marketplace operator can list model B and C data products' }
    }
    if (!draft.upstreamUrl) return { issue: 'api products require upstream_url' }

    let providerId: string | null = null
    let datasetId: string | null = null
    if (source !== 'A') {
      const provider = draft.providerName
        ? await this.repository.findProviderByName(draft.providerName)
        : null
      if (!provider || provider.status !== 'active') {
        return { issue: `Provider "${draft.providerName ?? ''}" is not an active provider` }
      }
      providerId = provider.id
      if (source === 'B') {
        const dataset = await this.repository.findDatasetByProvider(provider.id)
        if (!dataset) {
          return { issue: `Provider "${provider.name}" has no dataset with approved resale rights` }
        }
        datasetId = dataset.id
      }
    }

    product.source = source
    product.apiSource = {
      upstreamUrl: draft.upstreamUrl,
      providerId,
      datasetId,
      shareBps: source === 'C' ? (draft.shareBps ?? null) : null,
      unitCost: source !== 'C' && draft.cost ? parseUsdc(draft.cost) : 0n,
      cacheTtl: draft.cacheTtl ?? 60,
    }
    return { product }
  }
}
