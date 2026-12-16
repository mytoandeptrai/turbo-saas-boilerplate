import { createMock } from '@golevelup/ts-vitest'
import { ConflictException } from '@nestjs/common'
import { beforeEach, describe, expect, it } from 'vitest'

import { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'

import type { CrawlFeed } from '@/shared-kernel/application/ports/crawl-feed.port'
import type { CrawlRunLog } from '@/shared-kernel/application/ports/crawl-run-log.port'

const ok = { status: 'SUCCESS' as const, recordsIngested: 1, errorDetails: null }

describe('trigger crawl use case', () => {
  let runLog: ReturnType<typeof createMock<CrawlRunLog>>
  let govSeeds: ReturnType<typeof createMock<CrawlFeed>>
  let scholars4dev: ReturnType<typeof createMock<CrawlFeed>>
  let visa: ReturnType<typeof createMock<CrawlFeed>>
  let aggregators: ReturnType<typeof createMock<CrawlFeed>>
  let labor: ReturnType<typeof createMock<CrawlFeed>>[]
  let useCase: TriggerCrawlUseCase

  const lastUpdate = () => runLog.update.mock.calls.at(-1)![1]

  beforeEach(() => {
    runLog = createMock<CrawlRunLog>()
    govSeeds = createMock<CrawlFeed>()
    scholars4dev = createMock<CrawlFeed>()
    visa = createMock<CrawlFeed>()
    aggregators = createMock<CrawlFeed>()
    aggregators.listUrls.mockResolvedValue(['https://agg/a'])
    runLog.start.mockResolvedValue('run-1')
    runLog.update.mockResolvedValue()
    govSeeds.listUrls.mockResolvedValue(['https://gov/a', 'https://gov/b'])
    scholars4dev.listUrls.mockResolvedValue(['https://s4d/a'])
    visa.listUrls.mockResolvedValue(['https://visa/a'])
    for (const feed of [govSeeds, scholars4dev, visa, aggregators])
      feed.ingest.mockResolvedValue(ok)
    // The labor feeds are empty unless a test fills them
    labor = [createMock<CrawlFeed>(), createMock<CrawlFeed>(), createMock<CrawlFeed>()]
    for (const feed of labor) {
      feed.listUrls.mockResolvedValue([])
      feed.ingest.mockResolvedValue(ok)
    }
    useCase = new TriggerCrawlUseCase(
      runLog,
      govSeeds,
      scholars4dev,
      visa,
      aggregators,
      labor[0]!,
      labor[1]!,
      labor[2]!,
    )
  })

  it('returns the run id before any page is crawled', async () => {
    let finishPage!: () => void
    govSeeds.ingest.mockReturnValue(
      new Promise((resolve) => {
        finishPage = () => resolve(ok)
      }),
    )

    await expect(useCase.execute({ source: 'GOV_SEEDS' })).resolves.toEqual({
      crawlerLogId: 'run-1',
    })
    expect(runLog.start).toHaveBeenCalledWith('GOV_SEEDS')
    expect(runLog.update).not.toHaveBeenCalledWith(
      'run-1',
      expect.objectContaining({ status: 'SUCCESS' }),
    )

    finishPage()
    await useCase.whenIdle()
  })

  it('crawls only the requested feed and finishes the run as SUCCESS', async () => {
    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    expect(govSeeds.ingest.mock.calls.map(([url]) => url)).toEqual([
      'https://gov/a',
      'https://gov/b',
    ])
    expect(scholars4dev.listUrls).not.toHaveBeenCalled()
    expect(visa.listUrls).not.toHaveBeenCalled()
    expect(lastUpdate()).toMatchObject({
      status: 'SUCCESS',
      pagesTotal: 2,
      pagesProcessed: 2,
      recordsIngested: 2,
      errorDetails: null,
    })
  })

  it('reports progress after every page while the run is still RUNNING', async () => {
    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    const progress = runLog.update.mock.calls.map(([, p]) => [p.status, p.pagesProcessed])
    expect(progress).toEqual([
      ['RUNNING', 0],
      ['RUNNING', 1],
      ['RUNNING', 2],
      ['SUCCESS', 2],
    ])
  })

  it('runs every feed for ALL', async () => {
    await useCase.execute({ source: 'ALL' })
    await useCase.whenIdle()

    expect(govSeeds.ingest).toHaveBeenCalledTimes(2)
    expect(visa.ingest).toHaveBeenCalledTimes(1)
    expect(scholars4dev.ingest).toHaveBeenCalledTimes(1)
    expect(aggregators.ingest).toHaveBeenCalledTimes(1)
    expect(lastUpdate()).toMatchObject({ status: 'SUCCESS', pagesTotal: 5, pagesProcessed: 5 })
  })

  it('caps sitemap feeds at 5 pages unless a limit is given', async () => {
    await useCase.execute({ source: 'SCHOLARS4DEV' })
    await useCase.whenIdle()
    expect(scholars4dev.listUrls).toHaveBeenLastCalledWith(5)

    await useCase.execute({ source: 'SCHOLARS4DEV', limit: 12 })
    await useCase.whenIdle()
    expect(scholars4dev.listUrls).toHaveBeenLastCalledWith(12)

    await useCase.execute({ source: 'AGGREGATORS' })
    await useCase.whenIdle()
    expect(aggregators.listUrls).toHaveBeenLastCalledWith(5)
  })

  it('does not limit curated feeds', async () => {
    await useCase.execute({ source: 'GOV_SEEDS', limit: 1 })
    await useCase.whenIdle()

    expect(govSeeds.listUrls).toHaveBeenCalledWith(undefined)
  })

  it('finishes as FAILED when a page failed, after crawling the rest', async () => {
    govSeeds.ingest.mockResolvedValueOnce({
      status: 'FAILED',
      recordsIngested: 0,
      errorDetails: 'HTTP 403',
    })

    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    expect(govSeeds.ingest).toHaveBeenCalledTimes(2)
    expect(lastUpdate()).toMatchObject({
      status: 'FAILED',
      pagesProcessed: 2,
      recordsIngested: 1,
      errorDetails: 'https://gov/a: HTTP 403',
    })
  })

  it('carries on with the other feeds when one cannot be listed', async () => {
    govSeeds.listUrls.mockRejectedValue(new Error('catalog down'))

    await useCase.execute({ source: 'ALL' })
    await useCase.whenIdle()

    expect(visa.ingest).toHaveBeenCalledTimes(1)
    expect(lastUpdate()).toMatchObject({
      status: 'FAILED',
      pagesProcessed: 3,
      errorDetails: 'GOV_SEEDS: catalog down',
    })
  })

  it('finishes the run when a feed throws on a page', async () => {
    govSeeds.ingest.mockRejectedValueOnce(new Error('boom'))

    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    expect(lastUpdate()).toMatchObject({ status: 'FAILED', errorDetails: 'https://gov/a: boom' })
  })

  it('rejects a second trigger while a run is in progress', async () => {
    let finishPage!: () => void
    govSeeds.ingest.mockReturnValue(
      new Promise((resolve) => {
        finishPage = () => resolve(ok)
      }),
    )
    govSeeds.listUrls.mockResolvedValue(['https://gov/a'])

    await useCase.execute({ source: 'GOV_SEEDS' })
    await expect(useCase.execute({ source: 'VISA_FEEDS' })).rejects.toBeInstanceOf(
      ConflictException,
    )
    expect(runLog.start).toHaveBeenCalledTimes(1)

    finishPage()
    await useCase.whenIdle()
    await expect(useCase.execute({ source: 'VISA_FEEDS' })).resolves.toEqual({
      crawlerLogId: 'run-1',
    })
    await useCase.whenIdle()
  })

  it('rejects concurrent triggers issued in the same tick', async () => {
    const results = await Promise.allSettled([
      useCase.execute({ source: 'GOV_SEEDS' }),
      useCase.execute({ source: 'GOV_SEEDS' }),
    ])
    await useCase.whenIdle()

    expect(results.map((r) => r.status).toSorted()).toEqual(['fulfilled', 'rejected'])
  })

  it('frees the slot when the run could not be logged', async () => {
    runLog.start.mockRejectedValueOnce(new Error('db down'))

    await expect(useCase.execute({ source: 'GOV_SEEDS' })).rejects.toThrow('db down')
    await expect(useCase.execute({ source: 'GOV_SEEDS' })).resolves.toEqual({
      crawlerLogId: 'run-1',
    })
    await useCase.whenIdle()
  })

  it('still finishes the crawl when a progress update fails', async () => {
    runLog.update.mockRejectedValueOnce(new Error('db blip'))

    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    expect(govSeeds.ingest).toHaveBeenCalledTimes(2)
    expect(lastUpdate()).toMatchObject({ status: 'SUCCESS' })
  })

  it('closes a run whose final update was lost before starting the next one', async () => {
    runLog.update.mockRejectedValue(new Error('db down'))
    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()
    runLog.failUnfinished.mockClear()
    runLog.start.mockClear()

    await useCase.execute({ source: 'GOV_SEEDS' })
    await useCase.whenIdle()

    expect(runLog.failUnfinished).toHaveBeenCalledWith('Final status could not be saved')
    expect(runLog.failUnfinished.mock.invocationCallOrder[0]).toBeLessThan(
      runLog.start.mock.invocationCallOrder[0]!,
    )
  })

  it('does not report a run as running when none is active in this process', async () => {
    const stale = { data: [], total: 1, running: 1 }
    const settled = { data: [], total: 1, running: 0 }
    runLog.findPaginated.mockResolvedValueOnce(stale).mockResolvedValueOnce(settled)

    await expect(useCase.findLogs(1, 20)).resolves.toBe(settled)
    expect(runLog.failUnfinished).toHaveBeenCalledWith('Final status could not be saved')
  })

  it('leaves the active run alone when listing logs', async () => {
    let finishPage!: () => void
    govSeeds.ingest.mockReturnValue(
      new Promise((resolve) => {
        finishPage = () => resolve(ok)
      }),
    )
    await useCase.execute({ source: 'GOV_SEEDS' })
    runLog.failUnfinished.mockClear()
    const active = { data: [], total: 1, running: 1 }
    runLog.findPaginated.mockResolvedValue(active)

    await expect(useCase.findLogs(1, 20)).resolves.toBe(active)
    expect(runLog.failUnfinished).not.toHaveBeenCalled()

    finishPage()
    await useCase.whenIdle()
  })

  it('marks runs left over from a previous process as failed on startup', async () => {
    runLog.failUnfinished.mockResolvedValue(1)

    await useCase.onApplicationBootstrap()

    expect(runLog.failUnfinished).toHaveBeenCalledWith('Interrupted by a server restart')
  })

  it('runs the labor feeds, capping only the open-ended job-order feed', async () => {
    const [programs, jobOrders, agencies] = labor
    programs!.listUrls.mockResolvedValue(['https://labor/program'])
    jobOrders!.listUrls.mockResolvedValue(['https://labor/order'])
    agencies!.listUrls.mockResolvedValue(['https://labor/registry'])

    for (const source of ['LABOR_PROGRAMS', 'LABOR_JOB_ORDERS', 'LABOR_AGENCIES'] as const) {
      await useCase.execute({ source, limit: 3 })
      await useCase.whenIdle()
    }

    expect(programs!.listUrls).toHaveBeenCalledWith(undefined)
    expect(jobOrders!.listUrls).toHaveBeenCalledWith(3)
    expect(agencies!.listUrls).toHaveBeenCalledWith(undefined)
    expect(programs!.ingest).toHaveBeenCalledWith('https://labor/program')
    expect(jobOrders!.ingest).toHaveBeenCalledWith('https://labor/order')
    expect(agencies!.ingest).toHaveBeenCalledWith('https://labor/registry')
  })
})
