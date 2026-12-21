export const DATA_SOURCE_PORT = Symbol('DATA_SOURCE_PORT')

export interface DataRequest {
  slug: string
  source: string | null
  /** Secret upstream location with any placeholder already filled; never leaves the backend */
  upstreamUrl: string
  /** Headers for the upstream, including its decrypted credential */
  headers: Record<string, string>
  timeoutMs: number
  sample: unknown
  /** Value of a dynamic product, as the caller sent it */
  value?: string
  query: Record<string, string>
}

/** Resolves the payload of a data product; any failure means "nothing delivered" */
export interface DataSourcePort {
  fetch(request: DataRequest): Promise<unknown>
}
