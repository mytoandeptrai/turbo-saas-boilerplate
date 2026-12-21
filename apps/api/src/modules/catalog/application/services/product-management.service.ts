import { randomUUID } from 'node:crypto'

import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { parse } from 'csv-parse/sync'

import { DomainEventPublisher } from '@/app/events/domain-event-publisher'
import { FeatureFlags } from '@/app/features/feature-flags.service'
import { PRODUCT_REPOSITORY } from '@/modules/catalog/application/ports/product.repository.port'
import { ProductViewAssembler } from '@/modules/catalog/application/services/product-view.assembler'
import { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'
import { ProductStatus } from '@/modules/catalog/domain/enums/product-status.enum'
import { ProductHiddenError } from '@/modules/catalog/domain/errors'
import { parseCsv, toProductDrafts } from '@/modules/catalog/domain/product-csv'
import { missingColumns, toSheetProducts } from '@/modules/catalog/domain/product-sheet'
import { OutOfStockError } from '@/shared-kernel/application/ports/catalog.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SECRET_CIPHER } from '@/shared-kernel/application/ports/secret-cipher.port'
import { SOURCING_PORT } from '@/shared-kernel/application/ports/sourcing.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'
import { isUsdcAmount, parseUsdc } from '@/shared-kernel/domain/value-objects/usdc'

import type {
  ProductRepository,
  ProductFilter,
  ProductSort,
} from '@/modules/catalog/application/ports/product.repository.port'
import type { ProductListing } from '@/modules/catalog/domain/aggregates/product.aggregate'
import type { CsvIssue, ProductDraft } from '@/modules/catalog/domain/product-csv'
import type { SheetIssue, SheetProduct } from '@/modules/catalog/domain/product-sheet'
import type { CatalogPort, ProductSnapshot } from '@/shared-kernel/application/ports/catalog.port'
import type {
  MerchantPort,
  MerchantSnapshot,
} from '@/shared-kernel/application/ports/merchant.port'
import type { SecretCipher } from '@/shared-kernel/application/ports/secret-cipher.port'
import type { SourcingPort } from '@/shared-kernel/application/ports/sourcing.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

const DEFAULT_NETWORK = 'base'
/** Phase 1 sells on Base only */
const SHEET_NETWORK = 'base'
const DEFAULT_TIMEOUT_MS = 10_000
const MAX_CSV_ROWS = 500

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

export interface ManagedProductQuery {
  q?: string
  productType?: string
  status?: string
  sort?: ProductSort
  page?: number
  pageSize?: number
}

type Prepared =
  | { listing: ProductListing; issue?: undefined }
  | { listing?: undefined; issue: string }

const toSnapshot = (product: Product): ProductSnapshot => {
  const props = product.toProps()
  return {
    id: props.id,
    businessId: props.businessId,
    slug: props.slug,
    productType: props.productType,
    name: props.name,
    price: props.price,
    currency: props.currency,
    network: props.network,
    payTo: props.payTo,
    source: props.source,
    dynamic: props.dynamic,
    status: props.status,
    stock: props.stock,
    credits: props.credits,
    sample: props.sample,
    apiSource: props.apiSource
      ? {
          upstreamUrl: props.apiSource.upstreamUrl,
          authHeader: props.apiSource.authHeader,
          authValueEnc: props.apiSource.authValueEnc,
          providerId: props.apiSource.providerId,
          shareBps: props.apiSource.shareBps,
          unitCost: props.apiSource.unitCost,
          cacheTtl: props.apiSource.cacheTtl,
          timeoutMs: props.apiSource.timeoutMs,
        }
      : null,
  }
}

/** Seller product management and admin moderation; also answers other contexts through CATALOG_PORT */
@Injectable()
export class ProductManagementService implements CatalogPort {
  constructor(
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(SOURCING_PORT) private readonly sourcing: SourcingPort,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    private readonly features: FeatureFlags,
    private readonly views: ProductViewAssembler,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  async listOfBusiness(user: AuthUser, businessId: string, query: ManagedProductQuery) {
    await this.merchants.requireManagedBy(user, businessId)
    return this.#list({ ...query, businessId })
  }

  listAll(query: ManagedProductQuery) {
    return this.#list(query)
  }

  async create(user: AuthUser, businessId: string, draft: ProductDraft) {
    const business = await this.#requireActive(user, businessId)
    const { listing, issue } = await this.#prepare(business, draft)
    if (!listing) throw new UnprocessableEntityException(issue)
    return this.views.toManagedOne(await this.#save(Product.list(listing)))
  }

  /** Bulk import: valid rows are created, invalid rows are reported with their line number */
  async importCsv(user: AuthUser, businessId: string, csv: string) {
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
      const { listing, issue } = await this.#prepare(business, draft)
      if (listing) {
        await this.#save(Product.list(listing))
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

  /** Products of the business my merchant is connected to */
  async listOfConnected(user: AuthUser, query: ManagedProductQuery) {
    const business = await this.merchants.requireConnected(user)
    return this.#list({ ...query, ...this.features.hiddenProducts(), businessId: business.id })
  }

  /**
   * Phase 1 upload: the valid rows become the whole catalog of the connected business.
   * Invalid rows are reported with their line number; when no row is valid nothing changes.
   */
  async replaceFromSheet(user: AuthUser, csv: string) {
    const business = await this.merchants.requireConnected(user)
    const { records, lines } = this.#readSheet(csv)
    const wallets = business.wallets
      .filter((wallet) => wallet.network === SHEET_NETWORK)
      .map((wallet) => wallet.address)
    const { products: rows, issues } = toSheetProducts(records, wallets, lines)
    const errors: SheetIssue[] = [...issues]

    const accepted = await this.unitOfWork.run(async () => {
      await this.products.lockCatalog(business.id)
      const taken = await this.products.findBySlugs(rows.map((row) => row.slug))
      const owner = new Map(taken.map((product) => [product.slug, product]))
      const products: Product[] = []
      for (const row of rows) {
        const current = owner.get(row.slug)
        // The gateway addresses a product by its id alone, so ids are unique marketplace-wide
        if (current && current.businessId !== business.id) {
          errors.push({ row: row.row, message: `product_id "${row.slug}" is already taken` })
          continue
        }
        // A listing the admin took down stays down when it is uploaded again
        const hidden = current?.status === ProductStatus.HIDDEN
        products.push(this.#fromSheet(business, row, current?.id ?? randomUUID(), hidden))
      }
      if (products.length > 0) await this.products.replaceAllOfBusiness(business.id, products)
      return products
    })
    for (const product of accepted) await this.eventPublisher.publishEventsForAggregate(product)

    return {
      accepted: accepted.length,
      replaced: accepted.length > 0,
      productIds: accepted.map((product) => product.slug),
      errors: errors.toSorted((a, b) => a.row - b.row),
    }
  }

  /** A row with the wrong number of cells comes back as null and is reported like any bad row */
  #readSheet(csv: string): { records: (Record<string, string> | null)[]; lines: number[] } {
    let header: string[] = []
    let rows: string[][]
    let lines: number[]
    try {
      const parsed = parse(csv, {
        bom: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
        info: true,
      }) as unknown as { record: string[]; info: { lines: number } }[]
      ;[header = [], ...rows] = parsed.map((item) => item.record)
      // Blank lines and multi-line cells shift a record away from its index
      lines = parsed.slice(1).map((item) => item.info.lines)
      header = header.map((column) => column.trim().toLowerCase())
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'unreadable file'
      throw new BadRequestException(`The CSV file could not be read: ${reason}`)
    }
    const missing = missingColumns(header)
    if (missing.length > 0) {
      throw new BadRequestException(`The CSV file is missing the columns: ${missing.join(', ')}`)
    }
    const records = rows.map((cells) =>
      cells.length === header.length
        ? Object.fromEntries(header.map((column, index) => [column, cells[index] ?? '']))
        : null,
    )
    if (records.length === 0) throw new BadRequestException('The CSV file has no data rows')
    if (records.length > MAX_CSV_ROWS) {
      throw new BadRequestException(`A CSV file may contain at most ${MAX_CSV_ROWS} rows`)
    }
    return { records, lines }
  }

  #fromSheet(business: MerchantSnapshot, row: SheetProduct, id: string, hidden: boolean): Product {
    return Product.list(
      {
        id,
        merchantId: business.merchantId,
        businessId: business.id,
        slug: row.slug,
        productType: 'api',
        name: row.name,
        description: row.description,
        category: row.category ?? business.category,
        price: row.price,
        network: SHEET_NETWORK,
        payTo: row.payTo,
        // Phase 1 sells the merchant's own API: model A, no provider and no sourcing cost
        source: 'A',
        tags: row.tags,
        httpMethod: 'GET',
        dynamic: row.dynamic,
        dynamicExamples: row.dynamicExamples,
        stock: null,
        imageUrl: null,
        credits: null,
        sample: null,
        apiSource: {
          upstreamUrl: row.upstreamUrl,
          authHeader: row.auth?.header ?? null,
          authValueEnc: row.auth ? this.cipher.encrypt(row.auth.value) : null,
          providerId: null,
          datasetId: null,
          shareBps: null,
          unitCost: 0n,
          // Every call is paid for, so every call reaches the upstream
          cacheTtl: 0,
          timeoutMs: DEFAULT_TIMEOUT_MS,
        },
      },
      hidden ? ProductStatus.HIDDEN : row.active ? ProductStatus.ACTIVE : ProductStatus.DRAFT,
    )
  }

  async update(user: AuthUser, productId: string, input: ProductUpdate) {
    const product = await this.#requireOwned(user, productId)
    for (const amount of [input.price, input.cost]) {
      if (amount !== undefined && !isUsdcAmount(amount)) {
        throw new UnprocessableEntityException(`"${amount}" is not a valid USDC amount`)
      }
    }
    if (input.status) {
      try {
        product.setVisibility(input.status as ProductStatus.ACTIVE | ProductStatus.DRAFT)
      } catch (error) {
        if (error instanceof ProductHiddenError) throw new ForbiddenException(error.message)
        throw error
      }
    }
    product.updateDetails({
      name: input.name,
      description: input.description,
      category: input.category,
      price: input.price === undefined ? undefined : parseUsdc(input.price),
      stock: input.stock,
      imageUrl: input.imageUrl,
      credits: input.credits,
    })
    product.reconfigureSource({
      upstreamUrl: input.upstreamUrl,
      cacheTtl: input.cacheTtl,
      unitCost: input.cost === undefined ? undefined : parseUsdc(input.cost),
      shareBps: input.shareBps,
    })
    await this.#save(product)
    return this.views.toManagedOne(await this.#reload(product.id))
  }

  async delete(user: AuthUser, productId: string): Promise<void> {
    const product = await this.#requireOwned(user, productId)
    await this.products.delete(product.id)
  }

  /** Moderation: hide an infringing product or restore it */
  async moderate(id: string, status: 'active' | 'hidden') {
    const product = await this.products.findById(id)
    if (!product) throw new NotFoundException('Product not found')
    if (status === 'hidden') product.hide()
    else product.restore()
    await this.#save(product)
    return this.views.toManagedOne(await this.#reload(id))
  }

  // ----- CATALOG_PORT -----

  async findBySlug(slug: string): Promise<ProductSnapshot | null> {
    const product = await this.products.findBySlug(slug)
    return product ? toSnapshot(product) : null
  }

  async findBySlugs(slugs: string[]): Promise<ProductSnapshot[]> {
    return (await this.products.findBySlugs(slugs)).map(toSnapshot)
  }

  async reserveStock(
    items: { productId: string; name: string; quantity: number }[],
  ): Promise<void> {
    for (const item of items) {
      if (!(await this.products.takeStock(item.productId, item.quantity))) {
        throw new OutOfStockError(item.name)
      }
    }
  }

  async #list(
    query: ManagedProductQuery &
      Pick<ProductFilter, 'businessId' | 'excludeTypes' | 'excludeSources'>,
  ) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.products.search(
      {
        businessId: query.businessId,
        excludeTypes: query.excludeTypes,
        excludeSources: query.excludeSources,
        q: query.q?.trim() || undefined,
        productType: query.productType,
        status: query.status,
      },
      query.sort ?? 'newest',
      page,
      pageSize,
    )
    return {
      object: 'list' as const,
      data: await this.views.toManaged(items),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  async #requireActive(user: AuthUser, businessId: string): Promise<MerchantSnapshot> {
    const business = await this.merchants.requireManagedBy(user, businessId)
    if (business.status !== 'active') {
      throw new ForbiddenException('The business must be approved before it can list products')
    }
    return business
  }

  async #requireOwned(user: AuthUser, productId: string): Promise<Product> {
    const product = await this.products.findById(productId)
    if (!product) throw new NotFoundException('Product not found')
    await this.merchants.requireManagedBy(user, product.businessId)
    return product
  }

  async #save(product: Product): Promise<Product> {
    await this.products.save(product)
    await this.eventPublisher.publishEventsForAggregate(product)
    return product
  }

  /** Stock may have been sold while the product was being edited */
  async #reload(id: string): Promise<Product> {
    const product = await this.products.findById(id)
    if (!product) throw new NotFoundException('Product not found')
    return product
  }

  /** Applies the business rules shared by the form and the CSV import */
  async #prepare(business: MerchantSnapshot, draft: ProductDraft): Promise<Prepared> {
    const payTo = business.smartAccounts[DEFAULT_NETWORK]
    if (!payTo) return { issue: `Register a smart account on ${DEFAULT_NETWORK} first` }
    if (await this.products.findBySlug(draft.slug)) {
      return { issue: `product_id "${draft.slug}" is already taken` }
    }

    const listing: ProductListing = {
      id: randomUUID(),
      merchantId: business.merchantId,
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
      tags: [],
      httpMethod: 'GET',
      dynamic: false,
      dynamicExamples: [],
      stock: draft.productType === 'ecommerce' ? (draft.stock ?? 0) : null,
      imageUrl: draft.imageUrl ?? null,
      credits: draft.productType === 'ecommerce' ? null : (draft.credits ?? null),
      sample: draft.productType === 'api' ? (draft.sample ?? {}) : null,
      apiSource: null,
    }
    if (draft.productType !== 'api') return { listing }

    const source = draft.source ?? 'A'
    if (!business.isCompany && source !== 'A') {
      return { issue: 'Only the marketplace operator can list model B and C data products' }
    }
    if (!draft.upstreamUrl) return { issue: 'api products require upstream_url' }

    let providerId: string | null = null
    let datasetId: string | null = null
    if (source !== 'A') {
      const provider = draft.providerName
        ? await this.sourcing.findProviderByName(draft.providerName)
        : null
      if (!provider || provider.status !== 'active') {
        return { issue: `Provider "${draft.providerName ?? ''}" is not an active provider` }
      }
      providerId = provider.id
      if (source === 'B') {
        datasetId = await this.sourcing.findApprovedDatasetId(provider.id)
        if (!datasetId) {
          return { issue: `Provider "${provider.name}" has no dataset with approved resale rights` }
        }
      }
    }

    return {
      listing: {
        ...listing,
        source,
        apiSource: {
          upstreamUrl: draft.upstreamUrl,
          authHeader: null,
          authValueEnc: null,
          providerId,
          datasetId,
          shareBps: source === 'C' ? (draft.shareBps ?? null) : null,
          unitCost: source !== 'C' && draft.cost ? parseUsdc(draft.cost) : 0n,
          cacheTtl: draft.cacheTtl ?? 60,
          timeoutMs: DEFAULT_TIMEOUT_MS,
        },
      },
    }
  }
}
