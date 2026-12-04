export const PAGE_EXTRACTION_PORT = Symbol('PAGE_EXTRACTION_PORT')

/** What to ask the LLM for and how to validate its JSON answer. */
export interface ExtractionTask<T> {
  systemPrompt: string
  /** Validates the model output; throws when it does not match the expected shape */
  parse(json: unknown): T
}

export interface PageExtractionResult {
  targetUrl: string
  status: 'SUCCESS' | 'FAILED' | 'PARSE_ERROR'
  /** True when the page content matched the previous successful crawl and the LLM was skipped */
  unchanged: boolean
  providerUsed: string | null
  recordsIngested: number
  errorDetails: string | null
  runDurationMs: number
}

/**
 * Cross-context port for LLM-backed ingestion of a web page.
 * Implemented by the scholarship context, which owns the crawler, the
 * provider fallback chain and the crawler log.
 */
export interface PageExtractionPort {
  /**
   * Fetches the page, extracts structured data with the LLM pipeline unless
   * the content is unchanged, hands it to `persist` (which returns the number
   * of records stored) and logs the run. Never throws.
   */
  ingest<T>(
    targetUrl: string,
    task: ExtractionTask<T>,
    persist: (data: T) => Promise<number>,
  ): Promise<PageExtractionResult>
}
