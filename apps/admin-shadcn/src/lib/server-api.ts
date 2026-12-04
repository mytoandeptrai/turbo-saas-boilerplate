import createClient from 'openapi-fetch'

import { env } from '@/config/env'

import type { paths } from '@workspace/api-types'

/** How long a server-rendered page may reuse an API response, in seconds. */
export const REVALIDATE_SECONDS = 300

/**
 * API client for Server Components: public endpoints only, cached by Next.js.
 * Client Components use `api-client.ts`, which carries the user's token.
 */
export const serverApi = createClient<paths>({
  baseUrl: env.NEXT_PUBLIC_API_URL,
  fetch: (request) => globalThis.fetch(request, { next: { revalidate: REVALIDATE_SECONDS } }),
})

/** The response body, or null when the API is unreachable or answers with an error. */
export async function fetchOrNull<TData>(
  request: Promise<{ data?: TData; error?: unknown }>,
): Promise<TData | null> {
  try {
    const { data } = await request
    return data ?? null
  } catch {
    return null
  }
}

/**
 * One record: null when the API says it does not exist. An outage throws
 * instead, so the page answers 500 rather than a 404 that would drop it from
 * search results.
 */
export async function fetchDetail<TData>(
  request: Promise<{ data?: TData; response: Response }>,
): Promise<TData | null> {
  const { data, response } = await request
  if (data) return data
  if (response.status < 500) return null
  throw new Error(`API answered ${response.status} for ${response.url}`)
}
