import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common'

import { CrawlRunProgress } from '@/modules/crawlers/domain/crawl-run-progress'
import { CrawlSource, feedsOf } from '@/modules/crawlers/domain/enums/crawl-source.enum'
import {
  AGGREGATORS_FEED,
  GOV_SEEDS_FEED,
  LABOR_AGENCIES_FEED,
  LABOR_JOB_ORDERS_FEED,
  LABOR_PROGRAMS_FEED,
  SCHOLARS4DEV_FEED,
  VISA_FEED,
} from '@/shared-kernel/application/ports/crawl-feed.port'
import { CRAWL_RUN_LOG } from '@/shared-kernel/application/ports/crawl-run-log.port'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type { CrawlFeedName } from '@/modules/crawlers/domain/enums/crawl-source.enum'
import type { CrawlFeed } from '@/shared-kernel/application/ports/crawl-feed.port'
import type {
  CrawlLogRecord,
  CrawlRunLog,
} from '@/shared-kernel/application/ports/crawl-run-log.port'
import type { OnApplicationBootstrap } from '@nestjs/common'

/** Sitemap feeds are open-ended; a run takes their newest posts only */
export const DEFAULT_SITEMAP_PAGES = 5

const SITEMAP_FEEDS: ReadonlySet<CrawlFeedName> = new Set([
  CrawlSource.SCHOLARS4DEV,
  CrawlSource.AGGREGATORS,
  CrawlSource.LABOR_JOB_ORDERS,
])

export interface TriggerCrawlInput {
  source: CrawlSource
  /** Pages to take from each sitemap feed; curated feeds always run in full */
  limit?: number
}

/**
 * Starts a crawl in the background and tracks it in one crawler log row,
 * updated after every page. Runs are held in this process, so one run at a
 * time and a restart ends the run in progress.
 */
const LOST_FINAL_UPDATE = 'Final status could not be saved'

@Injectable()
export class TriggerCrawlUseCase implements OnApplicationBootstrap {
  readonly #logger = new Logger(TriggerCrawlUseCase.name)
  readonly #feeds: Record<CrawlFeedName, CrawlFeed>
  #active: Promise<void> | null = null

  constructor(
    @Inject(CRAWL_RUN_LOG) private readonly runLog: CrawlRunLog,
    @Inject(GOV_SEEDS_FEED) govSeeds: CrawlFeed,
    @Inject(SCHOLARS4DEV_FEED) scholars4dev: CrawlFeed,
    @Inject(VISA_FEED) visa: CrawlFeed,
    @Inject(AGGREGATORS_FEED) aggregators: CrawlFeed,
    @Inject(LABOR_PROGRAMS_FEED) laborPrograms: CrawlFeed,
    @Inject(LABOR_JOB_ORDERS_FEED) laborJobOrders: CrawlFeed,
    @Inject(LABOR_AGENCIES_FEED) laborAgencies: CrawlFeed,
  ) {
    this.#feeds = {
      GOV_SEEDS: govSeeds,
      SCHOLARS4DEV: scholars4dev,
      AGGREGATORS: aggregators,
      VISA_FEEDS: visa,
      LABOR_PROGRAMS: laborPrograms,
      LABOR_JOB_ORDERS: laborJobOrders,
      LABOR_AGENCIES: laborAgencies,
    }
  }

  /** A run cannot outlive the process that held it. */
  async onApplicationBootstrap(): Promise<void> {
    const interrupted = await this.runLog.failUnfinished('Interrupted by a server restart')
    if (interrupted > 0) {
      this.#logger.warn(`Marked ${interrupted} interrupted crawl run(s) as failed`)
    }
  }

  /** Returns as soon as the run is logged; the crawl itself continues in the background. */
  async execute(input: TriggerCrawlInput): Promise<{ crawlerLogId: string }> {
    if (this.#active) {
      throw new ConflictException({
        code: ErrorCode.RESOURCE_CONFLICT,
        message: 'A crawl is already running; wait for it to finish',
      })
    }

    // Claim the slot before the first await so two triggers cannot both pass the check
    let release!: () => void
    this.#active = new Promise<void>((resolve) => {
      release = resolve
    })
    const done = () => {
      this.#active = null
      release()
    }

    let crawlerLogId: string
    try {
      // No run is active in this process, so a row still RUNNING lost its final update
      await this.runLog.failUnfinished(LOST_FINAL_UPDATE)
      crawlerLogId = await this.runLog.start(input.source)
    } catch (error) {
      done()
      throw error
    }
    void this.#run(crawlerLogId, input).finally(done)
    return { crawlerLogId }
  }

  /** Resolves when the run in progress, if any, has finished. */
  whenIdle(): Promise<void> {
    return this.#active ?? Promise.resolve()
  }

  async findLogs(
    page: number,
    pageSize: number,
  ): Promise<{ data: CrawlLogRecord[]; total: number; running: number }> {
    const logs = await this.runLog.findPaginated(page, pageSize)
    if (logs.running === 0 || this.#active) return logs

    // Nothing is running in this process: those rows lost their final update
    await this.runLog.failUnfinished(LOST_FINAL_UPDATE)
    return this.runLog.findPaginated(page, pageSize)
  }

  /** Never throws: every outcome ends up in the run's log row. */
  async #run(crawlerLogId: string, input: TriggerCrawlInput): Promise<void> {
    const startedAt = Date.now()
    const progress = new CrawlRunProgress()
    const save = (finished: boolean) =>
      this.runLog
        .update(crawlerLogId, {
          ...progress.snapshot(finished),
          runDurationMs: Date.now() - startedAt,
        })
        .catch((error: unknown) => {
          this.#logger.error(`Could not update crawl run ${crawlerLogId}`, error)
        })

    try {
      for (const name of feedsOf(input.source)) {
        const feed = this.#feeds[name]
        let urls: string[]
        try {
          urls = await feed.listUrls(
            SITEMAP_FEEDS.has(name) ? (input.limit ?? DEFAULT_SITEMAP_PAGES) : undefined,
          )
        } catch (error) {
          progress.recordError(`${name}: ${error instanceof Error ? error.message : String(error)}`)
          await save(false)
          continue
        }
        progress.addPages(urls.length)
        await save(false)

        // One page at a time to stay under provider rate limits
        for (const url of urls) {
          let outcome
          try {
            outcome = await feed.ingest(url)
          } catch (error) {
            outcome = {
              status: 'FAILED' as const,
              recordsIngested: 0,
              errorDetails: error instanceof Error ? error.message : String(error),
            }
          }
          progress.recordPage({ url, ...outcome })
          await save(false)
        }
      }
    } finally {
      await save(true)
    }
  }
}
