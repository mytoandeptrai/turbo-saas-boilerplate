import { cache } from 'react'

import { fetchDetail, fetchOrNull, serverApi } from '@/lib/server-api'

/** Page size of the client lists, so the server render matches what hydrates */
const LIST_PAGE_SIZE = 10
const VISA_PAGE_SIZE = 100
/** Upper bound the API accepts per page */
const MAX_PAGE_SIZE = 100

/*
 * `cache` shares one request between `generateMetadata`, the page and the
 * Open Graph image of the same render.
 */

export const getScholarships = cache((countryCodes: string[] = []) =>
  fetchOrNull(
    serverApi.GET('/api/scholarships', {
      params: {
        query: {
          page: 1,
          pageSize: LIST_PAGE_SIZE,
          sortBy: 'deadline',
          sortOrder: 'asc',
          ...(countryCodes.length > 0 && { countryCodes }),
        },
      },
    }),
  ),
)

export const getPrograms = cache((countryCodes: string[] = []) =>
  fetchOrNull(
    serverApi.GET('/api/programs', {
      params: {
        query: {
          page: 1,
          pageSize: LIST_PAGE_SIZE,
          sortBy: 'universityName',
          sortOrder: 'asc',
          ...(countryCodes.length > 0 && { countryCodes }),
        },
      },
    }),
  ),
)

/** Safety stop for the page loop; far above any catalog this site will hold */
const MAX_PAGES = 50

interface Paginated<T> {
  data: T[]
  total: number
}

/** Every item of a paginated list, or null when the first page cannot be loaded. */
async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<Paginated<T> | null>,
): Promise<T[] | null> {
  const first = await fetchPage(1)
  if (!first) return null

  const items = [...first.data]
  for (let page = 2; items.length < first.total && page <= MAX_PAGES; page++) {
    const next = await fetchPage(page)
    if (!next || next.data.length === 0) break
    items.push(...next.data)
  }
  return items
}

export const getAllScholarships = cache(() =>
  fetchAllPages((page) =>
    fetchOrNull(
      serverApi.GET('/api/scholarships', {
        params: { query: { page, pageSize: MAX_PAGE_SIZE, sortBy: 'deadline', sortOrder: 'asc' } },
      }),
    ),
  ),
)

export const getAllPrograms = cache(() =>
  fetchAllPages((page) =>
    fetchOrNull(
      serverApi.GET('/api/programs', {
        params: {
          query: { page, pageSize: MAX_PAGE_SIZE, sortBy: 'universityName', sortOrder: 'asc' },
        },
      }),
    ),
  ),
)

export const getScholarship = cache((slug: string) =>
  fetchDetail(serverApi.GET('/api/scholarships/{slug}', { params: { path: { slug } } })),
)

export const getProgram = cache((id: string) =>
  fetchDetail(serverApi.GET('/api/programs/{id}', { params: { path: { id } } })),
)

export const getVisaPathways = cache((countries: string[] = []) =>
  fetchOrNull(
    serverApi.GET('/api/v1/visa-pathways', {
      params: {
        query: { pageSize: VISA_PAGE_SIZE, ...(countries.length > 0 && { countries }) },
      },
    }),
  ),
)

export const getVisaPathway = cache((idOrSlug: string) =>
  fetchDetail(serverApi.GET('/api/v1/visa-pathways/{id}', { params: { path: { id: idOrSlug } } })),
)

export const getLaborPrograms = cache(() => fetchOrNull(serverApi.GET('/api/v1/labor/programs')))

export const getLaborProgram = cache((slug: string) =>
  fetchDetail(serverApi.GET('/api/v1/labor/programs/{slug}', { params: { path: { slug } } })),
)

export interface JobOrderQuery {
  page?: number
  pageSize?: number
  countries?: string[]
  search?: string
}

export function getLaborJobOrders(query: JobOrderQuery = {}) {
  return fetchOrNull(serverApi.GET('/api/v1/labor/job-orders', { params: { query } }))
}

export const getAllLaborJobOrders = cache(() =>
  fetchAllPages((page) => getLaborJobOrders({ page, pageSize: MAX_PAGE_SIZE })),
)

export const getLaborJobOrder = cache((id: string) =>
  fetchDetail(serverApi.GET('/api/v1/labor/job-orders/{id}', { params: { path: { id } } })),
)

export interface AgencyQuery {
  page?: number
  search?: string
  status?: 'LISTED' | 'REMOVED'
}

export function getLaborAgencies(query: AgencyQuery = {}) {
  return fetchOrNull(serverApi.GET('/api/v1/labor/agencies', { params: { query } }))
}
