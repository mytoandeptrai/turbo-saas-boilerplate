import { QueryClient } from '@tanstack/react-query'
import createFetchClient from 'openapi-fetch'
import createClient from 'openapi-react-query'

import { getSession, setSession } from '@/lib/session'

import type { components, paths } from '@workspace/api-types'

export type Schemas = components['schemas']

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as {
    detail?: string
    title?: string
    errors?: { field?: string; message?: string }[]
  } | null
  const fields = body?.errors?.map((error) => error.message).filter(Boolean)
  const message = fields?.length
    ? fields.join('; ')
    : (body?.detail ?? body?.title ?? 'Request failed')
  return new ApiError(message, response.status)
}

let refreshing: Promise<boolean> | null = null

async function refresh(): Promise<boolean> {
  const session = getSession()
  if (!session) return false
  try {
    const response = await fetch(`${API_URL}/api/auth/refresh-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    })
    if (!response.ok) return false
    const data = (await response.json()) as { accessToken: string; refreshToken?: string }
    setSession({
      ...session,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken ?? session.refreshToken,
    })
    return true
  } catch {
    return false
  }
}

/** Fetch that attaches the bearer token and retries once after a token refresh */
export async function authFetch(input: Request | string, init?: RequestInit): Promise<Response> {
  const build = () => {
    // Always revalidate: marketplace data changes with every purchase
    const request = new Request(input instanceof Request ? input.clone() : input, {
      ...init,
      cache: 'no-cache',
    })
    const token = getSession()?.accessToken
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  }
  const response = await fetch(build())
  if (response.status !== 401 || !getSession()) return response

  refreshing ??= refresh().finally(() => {
    refreshing = null
  })
  if (await refreshing) return fetch(build())
  setSession(null)
  return response
}

export const fetchClient = createFetchClient<paths>({
  baseUrl: API_URL,
  fetch: (request) => authFetch(request),
})

fetchClient.use({
  onResponse: async ({ response }) => {
    if (!response.ok) throw await toApiError(response)
    return response
  },
})

export const api = createClient(fetchClient)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => !(error instanceof ApiError) && count < 2,
    },
  },
})

/** Refetch every cached GET under a marketplace path prefix */
export function invalidate(...prefixes: string[]) {
  return queryClient.invalidateQueries({
    predicate: (query) => {
      const path = query.queryKey[1]
      return typeof path === 'string' && prefixes.some((prefix) => path.startsWith(prefix))
    },
  })
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}
