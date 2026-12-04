/** Outcome of ingesting one page of a feed. */
export interface CrawlFeedPageResult {
  status: 'SUCCESS' | 'FAILED' | 'PARSE_ERROR'
  recordsIngested: number
  errorDetails: string | null
}

/**
 * A set of source pages a context knows how to ingest. Each context
 * publishes its feeds so the crawlers context can run them without
 * knowing how a page is fetched, extracted or stored.
 */
export interface CrawlFeed {
  /** Pages of the feed, most relevant first; `limit` caps open-ended feeds. */
  listUrls(limit?: number): Promise<string[]>
  /** Ingests one page and logs it. Never throws. */
  ingest(url: string): Promise<CrawlFeedPageResult>
}

export const GOV_SEEDS_FEED = Symbol('GOV_SEEDS_FEED')
export const SCHOLARS4DEV_FEED = Symbol('SCHOLARS4DEV_FEED')
export const AGGREGATORS_FEED = Symbol('AGGREGATORS_FEED')
export const VISA_FEED = Symbol('VISA_FEED')
