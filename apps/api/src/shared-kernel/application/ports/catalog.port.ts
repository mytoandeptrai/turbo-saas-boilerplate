export const CATALOG_PORT = Symbol('CATALOG_PORT')

/** Public path of the x402 gateway; a data product is served at `${DATA_GATEWAY_PATH}/<slug>` */
export const DATA_GATEWAY_PATH = '/api/x402'

export class OutOfStockError extends Error {
  constructor(readonly productName: string) {
    super(`"${productName}" is out of stock`)
  }
}

/** How a data product is sourced; never leaves the backend */
export interface ApiSourceSnapshot {
  upstreamUrl: string
  authHeader: string | null
  /** Encrypted upstream credential */
  authValueEnc: string | null
  providerId: string | null
  /** Provider share override in basis points (model C) */
  shareBps: number | null
  /** Cost per call in base units */
  unitCost: bigint
  cacheTtl: number
  timeoutMs: number
}

export interface ProductSnapshot {
  id: string
  businessId: string
  slug: string
  productType: string
  name: string
  /** Base units */
  price: bigint
  currency: string
  network: string
  payTo: string
  /** Data source model for api products: A | B | C */
  source: string | null
  /** The caller supplies one path value: `${DATA_GATEWAY_PATH}/<slug>/<value>` */
  dynamic: boolean
  status: string
  stock: number | null
  credits: number | null
  sample: unknown
  apiSource: ApiSourceSnapshot | null
}

export interface CatalogPort {
  findBySlug(slug: string): Promise<ProductSnapshot | null>
  findBySlugs(slugs: string[]): Promise<ProductSnapshot[]>
  /**
   * Takes the sold quantities out of stock; products without stock tracking are skipped.
   * @throws OutOfStockError
   */
  reserveStock(items: { productId: string; name: string; quantity: number }[]): Promise<void>
}
