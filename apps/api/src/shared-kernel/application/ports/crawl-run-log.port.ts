export type CrawlRunSource =
  | 'SCHOLARS4DEV'
  | 'AGGREGATORS'
  | 'GOV_SEEDS'
  | 'VISA_FEEDS'
  | 'LABOR_PROGRAMS'
  | 'LABOR_JOB_ORDERS'
  | 'LABOR_AGENCIES'
  | 'ALL'

export type CrawlLogStatus = 'RUNNING' | 'SUCCESS' | 'FAILED' | 'PARSE_ERROR'

/** A crawler log row: one ingested page, or a whole background run when `source` is set. */
export interface CrawlLogRecord {
  id: string
  targetUrl: string
  status: CrawlLogStatus
  providerUsed: string | null
  recordsIngested: number
  errorDetails: string | null
  runDurationMs: number
  source: CrawlRunSource | null
  pagesTotal: number | null
  pagesProcessed: number | null
  createdAt: Date
}

export interface CrawlRunProgress {
  status: CrawlLogStatus
  pagesTotal: number | null
  pagesProcessed: number
  recordsIngested: number
  errorDetails: string | null
  runDurationMs: number
}

/**
 * Tracks background crawl runs in the crawler log, which the scholarship
 * context owns.
 */
export interface CrawlRunLog {
  /** Opens a RUNNING row for the run and returns its id. */
  start(source: CrawlRunSource): Promise<string>
  update(id: string, progress: CrawlRunProgress): Promise<void>
  /** Marks runs left RUNNING by a stopped process as failed; returns how many. */
  failUnfinished(reason: string): Promise<number>
  findPaginated(
    page: number,
    pageSize: number,
  ): Promise<{ data: CrawlLogRecord[]; total: number; running: number }>
}

export const CRAWL_RUN_LOG = Symbol('CRAWL_RUN_LOG')
