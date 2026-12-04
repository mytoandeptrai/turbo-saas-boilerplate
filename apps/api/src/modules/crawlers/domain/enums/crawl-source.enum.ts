export const CrawlSource = {
  /** Scholarship posts from the scholars4dev.com sitemap */
  SCHOLARS4DEV: 'SCHOLARS4DEV',
  /** Scholarship posts from the sitemaps of other aggregator sites */
  AGGREGATORS: 'AGGREGATORS',
  /** Curated government scholarship pages */
  GOV_SEEDS: 'GOV_SEEDS',
  /** Official visa pathway pages */
  VISA_FEEDS: 'VISA_FEEDS',
  /** Every feed above, in that priority order */
  ALL: 'ALL',
} as const

export type CrawlSource = (typeof CrawlSource)[keyof typeof CrawlSource]

export type CrawlFeedName = Exclude<CrawlSource, 'ALL'>

/** Feeds a source expands to; government seeds first as they are the highest value. */
export function feedsOf(source: CrawlSource): CrawlFeedName[] {
  return source === CrawlSource.ALL
    ? [
        CrawlSource.GOV_SEEDS,
        CrawlSource.VISA_FEEDS,
        CrawlSource.SCHOLARS4DEV,
        CrawlSource.AGGREGATORS,
      ]
    : [source]
}
