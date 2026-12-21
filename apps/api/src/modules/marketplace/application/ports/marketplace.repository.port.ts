import type { CostKind } from '@/modules/marketplace/domain/accounting'
import type {
  MpApiSource,
  MpBusiness,
  MpCostEntry,
  MpCreditAccount,
  MpCreditLedger,
  MpDataset,
  MpOrder,
  MpPayout,
  MpProduct,
  MpProvider,
  MpSettings,
  MpTransaction,
} from '@workspace/database'

export const MARKETPLACE_REPOSITORY = Symbol('MARKETPLACE_REPOSITORY')

export type ApiSourceWithRelations = MpApiSource & {
  provider: MpProvider | null
  dataset: MpDataset | null
}

export type ProductWithRelations = MpProduct & {
  business: MpBusiness
  apiSource: ApiSourceWithRelations | null
}

export type BusinessWithCount = MpBusiness & { productCount: number }
export type DatasetWithProvider = MpDataset & { provider: MpProvider }
export type PayoutWithProvider = MpPayout & { provider: MpProvider }
export type CreditAccountWithDetails = MpCreditAccount & {
  business: MpBusiness
  ledger: MpCreditLedger[]
}
export type TransactionWithRelations = MpTransaction & {
  business: MpBusiness
  product: MpProduct | null
  costEntries: MpCostEntry[]
}

export interface Page<T> {
  items: T[]
  total: number
}

export type ProductSort = 'newest' | 'popular' | 'price_asc' | 'price_desc'

/** Settled activity of one product since a point in time */
export interface ProductActivity {
  productId: string
  calls: number
  volume: bigint
  buyers: number
  /** Attempts of any outcome, to derive a success rate */
  attempts: number
  lastCallAt: Date | null
}

export interface MarketActivity {
  transactions: number
  volume: bigint
  buyers: number
}

export interface ProductFilter {
  q?: string
  productType?: string
  category?: string
  source?: string
  businessId?: string
  businessSlug?: string
  /** Only active products of active businesses */
  publicOnly?: boolean
  sort?: ProductSort
  page: number
  pageSize: number
}

export interface NewBusiness {
  ownerId: string
  signetBusinessId: string
  merchantId: string
  name: string
  slug: string
  description: string
  category: string
  smartAccounts: Record<string, string>
}

export interface ApiSourceInput {
  upstreamUrl: string
  providerId: string | null
  datasetId: string | null
  shareBps: number | null
  unitCost: bigint
  cacheTtl: number
}

export interface NewProduct {
  businessId: string
  slug: string
  productType: string
  name: string
  description: string
  category: string
  price: bigint
  network: string
  payTo: string
  source: string | null
  stock: number | null
  imageUrl: string | null
  credits: number | null
  sample: unknown
  apiSource: ApiSourceInput | null
}

export interface ProductPatch {
  name?: string
  description?: string
  category?: string
  price?: bigint
  status?: string
  stock?: number | null
  imageUrl?: string | null
  credits?: number | null
  apiSource?: Partial<Pick<ApiSourceInput, 'upstreamUrl' | 'cacheTtl' | 'unitCost' | 'shareBps'>>
}

export interface OrderItem {
  productId: string
  slug: string
  name: string
  quantity: number
  /** Base units, serialised as string inside the JSON column */
  unitPrice: string
}

export interface NewOrder {
  orderNo: string
  businessId: string
  payer: string
  customerName: string
  customerEmail: string
  shippingAddress: string
  status: string
  items: OrderItem[]
  total: bigint
}

export interface NewTransaction {
  bizTxId: string
  idempotencyKey: string
  businessId: string
  productId: string | null
  orderId: string | null
  kind: 'api_call' | 'credit_call' | 'credit_topup' | 'order'
  source: string | null
  payer: string
  payTo: string
  amount: bigint
  creditsUsed: number
  revenue: bigint
  signetFee: bigint
  status: 'settled' | 'not_charged' | 'failed'
  cacheHit: boolean
  txHash: string | null
  failureReason: string | null
  costs: { kind: CostKind; amount: bigint; providerId: string | null }[]
  /** Signed credit movement applied atomically with the transaction */
  creditDelta?: number
  /** Marks the order as paid and decrements stock atomically */
  payOrder?: boolean
}

export interface TransactionFilter {
  businessId?: string
  payer?: string
  status?: string
  kind?: string
  page: number
  pageSize: number
}

export interface OutstandingShare {
  provider: MpProvider
  amount: bigint
  entryCount: number
  periodStart: Date
  periodEnd: Date
}

export interface MarketplaceRepository {
  getSettings(): Promise<MpSettings>
  updateSettings(
    data: Partial<Pick<MpSettings, 'platformFeeBps' | 'signetFeeBps' | 'commissionBps'>>,
  ): Promise<MpSettings>

  listBusinesses(filter: {
    ownerId?: string
    status?: string
    q?: string
  }): Promise<BusinessWithCount[]>
  findBusiness(id: string): Promise<MpBusiness | null>
  findBusinessBySlug(slug: string): Promise<BusinessWithCount | null>
  createBusiness(data: NewBusiness): Promise<MpBusiness>
  updateBusiness(
    id: string,
    data: Partial<Pick<MpBusiness, 'name' | 'description' | 'category' | 'status'>> & {
      smartAccounts?: Record<string, string>
    },
  ): Promise<MpBusiness>

  listProducts(filter: ProductFilter): Promise<Page<ProductWithRelations>>
  listCategories(): Promise<{ category: string; count: number }[]>
  findProductBySlug(slug: string): Promise<ProductWithRelations | null>
  findProductById(id: string): Promise<ProductWithRelations | null>
  findProductsBySlugs(slugs: string[]): Promise<ProductWithRelations[]>
  createProduct(data: NewProduct): Promise<ProductWithRelations>
  updateProduct(id: string, patch: ProductPatch): Promise<ProductWithRelations>
  deleteProduct(id: string): Promise<void>

  listProviders(): Promise<MpProvider[]>
  findProviderByName(name: string): Promise<MpProvider | null>
  createProvider(
    data: Pick<MpProvider, 'name' | 'contractRef' | 'shareBps' | 'payoutAddress'>,
  ): Promise<MpProvider>
  updateProvider(
    id: string,
    data: Partial<Pick<MpProvider, 'contractRef' | 'shareBps' | 'payoutAddress' | 'status'>>,
  ): Promise<MpProvider | null>
  listDatasets(): Promise<DatasetWithProvider[]>
  findDatasetByProvider(providerId: string): Promise<MpDataset | null>
  createDataset(
    data: Pick<MpDataset, 'providerId' | 'name' | 'acquisitionCost' | 'rights' | 'storageRef'>,
  ): Promise<DatasetWithProvider>
  updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null>

  findTransactionByIdempotencyKey(key: string): Promise<MpTransaction | null>
  /**
   * Persists a transaction with its cost lines, credit movement and order
   * payment in one database transaction.
   * @throws DuplicateTransactionError | InsufficientCreditsError | OutOfStockError | InvalidOrderStateError
   */
  recordTransaction(data: NewTransaction): Promise<MpTransaction>
  listTransactions(filter: TransactionFilter): Promise<Page<TransactionWithRelations>>
  /** Settled transactions with cost lines, for reporting */
  listSettled(filter: { businessId?: string; from?: Date }): Promise<TransactionWithRelations[]>
  countByStatus(filter: { businessId?: string; from?: Date }): Promise<Record<string, number>>
  productActivity(productIds: string[], from: Date): Promise<ProductActivity[]>
  /** Settled calls per product and UTC day (YYYY-MM-DD) */
  productDailyCalls(
    productIds: string[],
    from: Date,
  ): Promise<{ productId: string; day: string; calls: number }[]>
  marketActivity(from: Date): Promise<MarketActivity>
  /** Latest settled payments for data products, newest first */
  listRecentCalls(filter: {
    productId?: string
    limit: number
  }): Promise<TransactionWithRelations[]>

  createOrders(orders: NewOrder[]): Promise<MpOrder[]>
  findOrder(id: string): Promise<(MpOrder & { business: MpBusiness }) | null>
  listOrders(filter: {
    businessId?: string
    payer?: string
  }): Promise<(MpOrder & { business: MpBusiness })[]>
  /** Compare-and-set status change; returns null when the order moved on */
  transitionOrder(id: string, from: string, to: string): Promise<MpOrder | null>

  listCreditAccounts(payer: string): Promise<CreditAccountWithDetails[]>
  getCreditBalance(businessId: string, payer: string): Promise<number>

  listOutstandingShares(): Promise<OutstandingShare[]>
  /** Sweeps the provider's unpaid share entries created up to `until` into one payout */
  createPayout(providerId: string, txHash: string, until: Date): Promise<PayoutWithProvider | null>
  listPayouts(): Promise<PayoutWithProvider[]>
}
