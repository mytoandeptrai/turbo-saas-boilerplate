import type { components } from '@workspace/api-types'

export type CrawlerLog = components['schemas']['CrawlerLogDto']
export type CrawlSource = components['schemas']['TriggerCrawlRequestDto']['source']

export const SOURCE_LABELS: Record<CrawlSource, string> = {
  ALL: 'Tất cả nguồn',
  GOV_SEEDS: 'Học bổng chính phủ',
  SCHOLARS4DEV: 'Scholars4dev',
  AGGREGATORS: 'Trang tổng hợp học bổng khác',
  VISA_FEEDS: 'Trang visa chính thức',
  LABOR_PROGRAMS: 'Chương trình lao động ngoài nước',
  LABOR_JOB_ORDERS: 'Đơn hàng lao động',
  LABOR_AGENCIES: 'Danh sách tổ chức phái cử (OTIT)',
}

export const SOURCE_ITEMS = (Object.keys(SOURCE_LABELS) as CrawlSource[]).map((value) => ({
  value,
  label: SOURCE_LABELS[value],
}))

export const STATUS_LABELS: Record<CrawlerLog['status'], string> = {
  RUNNING: 'Đang chạy',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  PARSE_ERROR: 'Lỗi phân tích',
}

/** "3/9 trang" while the total is known, "3 trang" before the feeds are listed. */
export function formatPages(log: Pick<CrawlerLog, 'pagesTotal' | 'pagesProcessed'>): string {
  const processed = log.pagesProcessed ?? 0
  return log.pagesTotal === null ? `${processed} trang` : `${processed}/${log.pagesTotal} trang`
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds} giây`
  return `${Math.floor(seconds / 60)} phút ${seconds % 60} giây`
}

/** Polling interval: fast while a run is in progress, slow otherwise. */
export function pollInterval(running: number | undefined): number {
  return running !== undefined && running > 0 ? 3000 : 15_000
}
