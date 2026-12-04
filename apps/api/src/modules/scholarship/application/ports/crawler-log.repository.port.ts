import type { LlmProviderName } from '@/modules/scholarship/application/ports/llm-extractor.port'

export const CrawlStatus = {
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  PARSE_ERROR: 'PARSE_ERROR',
} as const

export type CrawlStatus = (typeof CrawlStatus)[keyof typeof CrawlStatus]

export interface CrawlerLogEntry {
  targetUrl: string
  status: CrawlStatus
  providerUsed: LlmProviderName | null
  recordsIngested: number
  contentHash: string | null
  errorDetails: string | null
  runDurationMs: number
}

export interface CrawlerLog extends CrawlerLogEntry {
  id: string
  createdAt: Date
}

export interface CrawlerLogRepository {
  record(entry: CrawlerLogEntry): Promise<void>
  /** Content hash of the most recent successful crawl of this URL. */
  findLastSuccessfulHash(targetUrl: string): Promise<string | null>
  findPaginated(page: number, pageSize: number): Promise<{ data: CrawlerLog[]; total: number }>
}

export const CRAWLER_LOG_REPOSITORY = Symbol('CRAWLER_LOG_REPOSITORY')
