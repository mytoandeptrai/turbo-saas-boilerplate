export const SourceKind = {
  /** Curated high-value government scholarship pages */
  SEEDS: 'SEEDS',
  /** Scholarship posts discovered from the scholars4dev.com sitemap */
  SCHOLARS4DEV: 'SCHOLARS4DEV',
  /** Scholarship posts discovered from the sitemaps of other aggregator sites */
  AGGREGATORS: 'AGGREGATORS',
} as const

export type SourceKind = (typeof SourceKind)[keyof typeof SourceKind]

export interface SourceCatalog {
  /** URLs to ingest for a source, most relevant first, at most `limit`. */
  listUrls(source: SourceKind, limit: number): Promise<string[]>
}

export const SOURCE_CATALOG = Symbol('SOURCE_CATALOG')
