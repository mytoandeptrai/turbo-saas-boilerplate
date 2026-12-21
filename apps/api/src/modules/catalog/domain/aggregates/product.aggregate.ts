import { ProductStatus } from '@/modules/catalog/domain/enums/product-status.enum'
import { ProductHiddenError } from '@/modules/catalog/domain/errors'
import { ProductListedEvent } from '@/modules/catalog/domain/events/product-listed.event'
import { ProductModeratedEvent } from '@/modules/catalog/domain/events/product-moderated.event'
import { BaseAggregateRoot } from '@/shared-kernel/domain/base-aggregate-root'

/** How a data product is sourced; never leaves the backend */
export interface ApiSource {
  upstreamUrl: string
  /** Header sent to the upstream with the decrypted credential */
  authHeader: string | null
  /** Upstream credential, encrypted */
  authValueEnc: string | null
  providerId: string | null
  datasetId: string | null
  /** Provider share override in basis points (model C) */
  shareBps: number | null
  /** Cost per call in base units */
  unitCost: bigint
  cacheTtl: number
  timeoutMs: number
}

export interface ProductProps {
  id: string
  /** Tenant, copied from the business */
  merchantId: string
  businessId: string
  slug: string
  productType: string
  name: string
  description: string
  category: string
  /** Base units */
  price: bigint
  currency: string
  network: string
  payTo: string
  /** Data source model for api products: A | B | C */
  source: string | null
  tags: string[]
  httpMethod: string
  /** The caller supplies one path value that fills the upstream URL placeholder */
  dynamic: boolean
  dynamicExamples: string[]
  status: ProductStatus
  stock: number | null
  imageUrl: string | null
  credits: number | null
  sample: unknown
  apiSource: ApiSource | null
  createdAt: Date
}

export type ProductListing = Omit<ProductProps, 'status' | 'currency' | 'createdAt'>

export interface ProductDetails {
  name?: string
  description?: string
  category?: string
  price?: bigint
  stock?: number
  imageUrl?: string
  credits?: number
}

export type ApiSourceChanges = Partial<
  Pick<ApiSource, 'upstreamUrl' | 'cacheTtl' | 'unitCost' | 'shareBps'>
>

/** What changed since the aggregate was loaded; only these columns are written back */
export interface ProductChanges extends ProductDetails {
  status?: ProductStatus
  apiSource?: ApiSourceChanges
}

const defined = <T extends object>(value: T): Partial<T> =>
  Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>

/** A listing in the catalog: physical goods, a paid data API or a prepaid credit package */
export class Product extends BaseAggregateRoot {
  #props: ProductProps
  #changes: ProductChanges = {}
  readonly #isNew: boolean

  private constructor(props: ProductProps, isNew: boolean) {
    super()
    this.#props = props
    this.#isNew = isNew
  }

  static list(listing: ProductListing, status = ProductStatus.ACTIVE): Product {
    const product = new Product(
      { ...listing, status, currency: 'USDC', createdAt: new Date() },
      true,
    )
    product.addDomainEvent(new ProductListedEvent(listing.id, listing.businessId, listing.slug))
    return product
  }

  static reconstitute(props: ProductProps): Product {
    return new Product(props, false)
  }

  get id(): string {
    return this.#props.id
  }

  get businessId(): string {
    return this.#props.businessId
  }

  get slug(): string {
    return this.#props.slug
  }

  get status(): ProductStatus {
    return this.#props.status
  }

  get apiSource(): ApiSource | null {
    return this.#props.apiSource
  }

  get isNew(): boolean {
    return this.#isNew
  }

  get isPublic(): boolean {
    return this.#props.status === ProductStatus.ACTIVE
  }

  /** Immutable snapshot for persistence and read models */
  toProps(): ProductProps {
    return { ...this.#props }
  }

  /** Columns to write back; concurrent stock sales are not overwritten by unrelated edits */
  get changes(): ProductChanges {
    return this.#changes
  }

  updateDetails(details: ProductDetails): void {
    const changes = defined(details)
    this.#props = { ...this.#props, ...changes }
    this.#changes = { ...this.#changes, ...changes }
  }

  /** Only data products have a source; the provider share applies to brokered (model C) data */
  reconfigureSource(changes: ApiSourceChanges): void {
    const source = this.#props.apiSource
    if (!source) return
    const applied = defined({
      ...changes,
      shareBps: this.#props.source === 'C' ? changes.shareBps : undefined,
    })
    this.#props = { ...this.#props, apiSource: { ...source, ...applied } }
    this.#changes = { ...this.#changes, apiSource: { ...this.#changes.apiSource, ...applied } }
  }

  /** The seller publishes or unpublishes; a product hidden by an admin stays hidden */
  setVisibility(status: ProductStatus.ACTIVE | ProductStatus.DRAFT): void {
    if (this.#props.status === ProductStatus.HIDDEN) throw new ProductHiddenError()
    this.#setStatus(status)
  }

  /** Admin moderation */
  hide(): void {
    this.#setStatus(ProductStatus.HIDDEN)
    this.addDomainEvent(new ProductModeratedEvent(this.id, true))
  }

  restore(): void {
    this.#setStatus(ProductStatus.ACTIVE)
    this.addDomainEvent(new ProductModeratedEvent(this.id, false))
  }

  #setStatus(status: ProductStatus): void {
    this.#props = { ...this.#props, status }
    this.#changes = { ...this.#changes, status }
  }
}
