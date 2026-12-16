import { describe, expect, it } from 'vitest'

import { CrawlRunProgress } from '@/modules/crawlers/domain/crawl-run-progress'

const page = (overrides: Partial<Parameters<CrawlRunProgress['recordPage']>[0]> = {}) => ({
  url: 'https://example.org/a',
  status: 'SUCCESS' as const,
  recordsIngested: 2,
  errorDetails: null,
  ...overrides,
})

describe('crawl run progress', () => {
  it('is running with an unknown total before any feed is listed', () => {
    expect(new CrawlRunProgress().snapshot(false)).toEqual({
      status: 'RUNNING',
      pagesTotal: null,
      pagesProcessed: 0,
      recordsIngested: 0,
      errorDetails: null,
    })
  })

  it('adds up pages and records across feeds', () => {
    const progress = new CrawlRunProgress()
    progress.addPages(2)
    progress.addPages(3)
    progress.recordPage(page())
    progress.recordPage(page({ recordsIngested: 5 }))

    expect(progress.snapshot(false)).toMatchObject({
      status: 'RUNNING',
      pagesTotal: 5,
      pagesProcessed: 2,
      recordsIngested: 7,
    })
  })

  it('succeeds when every page succeeded', () => {
    const progress = new CrawlRunProgress()
    progress.addPages(1)
    progress.recordPage(page())

    expect(progress.snapshot(true)).toMatchObject({ status: 'SUCCESS', errorDetails: null })
  })

  it('succeeds with nothing to crawl', () => {
    const progress = new CrawlRunProgress()
    progress.addPages(0)

    expect(progress.snapshot(true)).toMatchObject({ status: 'SUCCESS', pagesTotal: 0 })
  })

  it('fails and names the page when one page failed', () => {
    const progress = new CrawlRunProgress()
    progress.addPages(2)
    progress.recordPage(page())
    progress.recordPage(
      page({
        url: 'https://example.org/b',
        status: 'FAILED',
        recordsIngested: 0,
        errorDetails: 'HTTP 403',
      }),
    )

    const snapshot = progress.snapshot(true)
    expect(snapshot.status).toBe('FAILED')
    expect(snapshot.errorDetails).toBe('https://example.org/b: HTTP 403')
    expect(snapshot.recordsIngested).toBe(2)
  })

  it('stays running while pages remain even after a failure', () => {
    const progress = new CrawlRunProgress()
    progress.recordPage(page({ status: 'PARSE_ERROR', recordsIngested: 0 }))

    expect(progress.snapshot(false)).toMatchObject({
      status: 'RUNNING',
      errorDetails: 'https://example.org/a: PARSE_ERROR',
    })
  })

  it('fails when a feed could not be listed', () => {
    const progress = new CrawlRunProgress()
    progress.recordError('SCHOLARS4DEV: sitemap unreachable')

    expect(progress.snapshot(true)).toMatchObject({
      status: 'FAILED',
      errorDetails: 'SCHOLARS4DEV: sitemap unreachable',
    })
  })

  it('caps very long error details', () => {
    const progress = new CrawlRunProgress()
    progress.recordError('x'.repeat(10_000))

    expect(progress.snapshot(true).errorDetails).toHaveLength(4001)
  })
})
