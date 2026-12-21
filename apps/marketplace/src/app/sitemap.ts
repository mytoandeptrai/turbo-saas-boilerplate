import { appPaths } from '@/config/app-paths'
import { env } from '@/config/env'
import { features } from '@/config/features'

import type { Schemas } from '@/lib/api'
import type { MetadataRoute } from 'next'

// Product and merchant pages come from the API, which is not reachable at build time
export const dynamic = 'force-dynamic'

const PAGE_SIZE = 100
const MAX_PAGES = 50

async function fetchList<T>(path: string): Promise<T[]> {
  try {
    const response = await fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, { cache: 'no-store' })
    if (!response.ok) return []
    const body = (await response.json()) as { data: T[] }
    return body.data
  } catch {
    return []
  }
}

async function fetchProducts(): Promise<Schemas['CatalogProductDto'][]> {
  const products: Schemas['CatalogProductDto'][] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const batch = await fetchList<Schemas['CatalogProductDto']>(
      `/api/marketplace/products?pageSize=${PAGE_SIZE}&page=${page}`,
    )
    products.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }
  return products
}

/** Public storefront only; the account, seller and admin areas need a session */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, businesses] = await Promise.all([
    fetchProducts(),
    features.multiMerchant
      ? fetchList<Schemas['BusinessDto']>('/api/marketplace/businesses')
      : Promise.resolve([]),
  ])
  const lastModified = new Date()
  const url = (path: string) => new URL(path, env.NEXT_PUBLIC_APP_URL).toString()

  return [
    { url: url(appPaths.home.href), lastModified, changeFrequency: 'hourly', priority: 1 },
    { url: url(appPaths.catalog.href), lastModified, changeFrequency: 'hourly', priority: 0.9 },
    ...(features.multiMerchant
      ? [
          {
            url: url(appPaths.merchants.href),
            lastModified,
            changeFrequency: 'daily' as const,
            priority: 0.7,
          },
        ]
      : []),
    { url: url(appPaths.playground.href), lastModified, changeFrequency: 'monthly', priority: 0.5 },
    { url: url(appPaths.llms.href), lastModified, changeFrequency: 'hourly', priority: 0.5 },
    ...products.map((product) => ({
      url: url(appPaths.products.detail.getHref(product.slug)),
      lastModified,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...businesses.map((business) => ({
      url: url(appPaths.merchants.detail.getHref(business.slug)),
      lastModified,
      changeFrequency: 'daily' as const,
      priority: 0.6,
    })),
  ]
}
