const MAX_ERROR_LENGTH = 4000

export interface CrawlPageOutcome {
  url: string
  status: 'SUCCESS' | 'FAILED' | 'PARSE_ERROR'
  recordsIngested: number
  errorDetails: string | null
}

export interface CrawlRunSnapshot {
  status: 'RUNNING' | 'SUCCESS' | 'FAILED'
  pagesTotal: number | null
  pagesProcessed: number
  recordsIngested: number
  errorDetails: string | null
}

/** Running tally of a background crawl; a run fails when any of its pages did. */
export class CrawlRunProgress {
  #pagesTotal: number | null = null
  #pagesProcessed = 0
  #recordsIngested = 0
  readonly #errors: string[] = []

  /** More pages became known, e.g. once a feed's sitemap was read. */
  addPages(count: number): void {
    this.#pagesTotal = (this.#pagesTotal ?? 0) + count
  }

  recordPage(outcome: CrawlPageOutcome): void {
    this.#pagesProcessed += 1
    this.#recordsIngested += outcome.recordsIngested
    if (outcome.status !== 'SUCCESS') {
      this.#errors.push(`${outcome.url}: ${outcome.errorDetails ?? outcome.status}`)
    }
  }

  /** A failure outside any single page, e.g. a feed whose page list could not be read. */
  recordError(message: string): void {
    this.#errors.push(message)
  }

  snapshot(finished: boolean): CrawlRunSnapshot {
    const errorDetails = this.#errors.length > 0 ? this.#errors.join('\n') : null
    let status: CrawlRunSnapshot['status'] = 'RUNNING'
    if (finished) status = errorDetails === null ? 'SUCCESS' : 'FAILED'

    return {
      status,
      pagesTotal: this.#pagesTotal,
      pagesProcessed: this.#pagesProcessed,
      recordsIngested: this.#recordsIngested,
      errorDetails:
        errorDetails !== null && errorDetails.length > MAX_ERROR_LENGTH
          ? `${errorDetails.slice(0, MAX_ERROR_LENGTH)}…`
          : errorDetails,
    }
  }
}
