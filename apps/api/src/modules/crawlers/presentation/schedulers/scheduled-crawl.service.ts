import { ConflictException, Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Cron } from '@nestjs/schedule'

import { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'
import { CrawlSource } from '@/modules/crawlers/domain/enums/crawl-source.enum'

import type { Env } from '@/app/config/env.schema'

/**
 * Starts the full crawl once a day, when SCHEDULED_CRAWL_ENABLED is set.
 *
 * The timer lives in this process: a host that suspends an idle service
 * skips the run, and several instances would each start their own.
 */
@Injectable()
export class ScheduledCrawlService {
  readonly #logger = new Logger(ScheduledCrawlService.name)

  constructor(
    private readonly triggerCrawl: TriggerCrawlUseCase,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** 19:00 UTC is 02:00 in Vietnam, when the portal is quiet. */
  @Cron('0 19 * * *', { timeZone: 'UTC' })
  async crawlEverything(): Promise<void> {
    if (!this.config.get('SCHEDULED_CRAWL_ENABLED', { infer: true })) return
    try {
      const { crawlerLogId } = await this.triggerCrawl.execute({ source: CrawlSource.ALL })
      this.#logger.log(`Started scheduled crawl ${crawlerLogId}`)
    } catch (error) {
      if (error instanceof ConflictException) {
        this.#logger.warn('Skipped the scheduled crawl: another crawl is still running')
        return
      }
      this.#logger.error('Could not start the scheduled crawl', error)
    }
  }
}
