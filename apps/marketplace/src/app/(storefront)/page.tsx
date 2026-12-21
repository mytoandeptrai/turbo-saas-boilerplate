import { redirect } from 'next/navigation'

import { appPaths } from '@/config/app-paths'
import { CatalogHero } from '@/features/catalog/components/catalog-hero'

const CATALOG_PARAMS = ['q', 'type', 'source', 'sort', 'view', 'category', 'page']

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const query = new URLSearchParams()

  for (const key of CATALOG_PARAMS) {
    const value = params[key]
    const first = Array.isArray(value) ? value[0] : value

    if (first) query.set(key, first)
  }

  // The catalog used to live here, so links saved with its filters still open it
  if (query.size > 0) redirect(`${appPaths.catalog.href}?${query}`)

  return <CatalogHero />
}
