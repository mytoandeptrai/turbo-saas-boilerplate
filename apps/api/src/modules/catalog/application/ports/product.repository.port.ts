import type { Product } from '@/modules/catalog/domain/aggregates/product.aggregate'

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY')

export type ProductSort = 'newest' | 'price_asc' | 'price_desc'

export interface ProductFilter {
  q?: string
  productType?: string
  category?: string
  source?: string
  businessId?: string
  businessSlug?: string
  status?: string
  /** Product types that are switched off */
  excludeTypes?: string[]
  /** Data source models that are switched off */
  excludeSources?: string[]
  /** Only active products of active businesses */
  publicOnly?: boolean
}

export interface Page<T> {
  items: T[]
  total: number
}

export interface ProductRepository {
  findById(id: string): Promise<Product | null>
  findBySlug(slug: string): Promise<Product | null>
  findBySlugs(slugs: string[]): Promise<Product[]>
  /** In the order of `ids`; unknown ids are skipped */
  findByIds(ids: string[]): Promise<Product[]>
  search(
    filter: ProductFilter,
    sort: ProductSort,
    page: number,
    pageSize: number,
  ): Promise<Page<Product>>
  /** Ids of every match, ordered by slug */
  searchIds(filter: ProductFilter): Promise<string[]>
  count(filter: ProductFilter): Promise<number>
  /** Public products per category */
  countByCategory(filter?: ProductFilter): Promise<{ category: string; count: number }[]>
  /** Inserts a new product, or writes back the changes of a loaded one */
  save(product: Product): Promise<void>
  delete(id: string): Promise<void>
  /** Makes concurrent catalog replacements of one business wait for each other */
  lockCatalog(businessId: string): Promise<void>
  /** Swaps the whole catalog of a business in one transaction; its transactions stay */
  replaceAllOfBusiness(businessId: string, products: Product[]): Promise<void>
  /** Atomic; false when the product is gone or its tracked stock is too low */
  takeStock(productId: string, quantity: number): Promise<boolean>
}
