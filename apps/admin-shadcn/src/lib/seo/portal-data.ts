import { cache } from 'react'

import { fetchDetail, fetchOrNull, serverApi } from '@/lib/server-api'

/** Page size of the client lists, so the server render matches what hydrates */
const LIST_PAGE_SIZE = 10
const VISA_PAGE_SIZE = 100
/** Upper bound the API accepts per page; enough for the sitemap and landing pages */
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

export const getAllScholarships = cache(() =>
  fetchOrNull(
    serverApi.GET('/api/scholarships', {
      params: { query: { page: 1, pageSize: MAX_PAGE_SIZE, sortBy: 'deadline', sortOrder: 'asc' } },
    }),
  ),
)

export const getAllPrograms = cache(() =>
  fetchOrNull(
    serverApi.GET('/api/programs', {
      params: {
        query: { page: 1, pageSize: MAX_PAGE_SIZE, sortBy: 'universityName', sortOrder: 'asc' },
      },
    }),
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
