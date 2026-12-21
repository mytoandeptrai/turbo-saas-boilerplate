export const DATA_SOURCE_PORT = Symbol('DATA_SOURCE_PORT')

export interface DataRequest {
  slug: string
  source: string | null
  /** Secret upstream location; never leaves the backend */
  upstreamUrl: string
  timeoutMs: number
  sample: unknown
  query: Record<string, string>
}

/**
 * Resolves the payload of a data product:
 * A = internal generator, B = purchased dataset, C = third-party API.
 */
export interface DataSourcePort {
  fetch(request: DataRequest): Promise<unknown>
}
