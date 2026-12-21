/**
 * API module exports
 *
 * Type-safe API client based on openapi-fetch + openapi-react-query
 *
 * @example
 * ```tsx
 * import { $api } from '@/lib/api'
 *
 * function Products() {
 *   const { data } = $api.useQuery('get', '/api/marketplace/products')
 *   return <ul>{data?.data.map((product) => <li key={product.id}>{product.name}</li>)}</ul>
 * }
 * ```
 */

import createQueryClient from 'openapi-react-query'

import { apiClient } from './api-client'

import type { components } from '@workspace/api-types'

export const $api = createQueryClient(apiClient)

// Re-export types for use in features
export type { paths, components } from '@workspace/api-types'

export type Schemas = components['schemas']

// Re-export the API client (for non-React usage)
export { apiClient } from './api-client'
