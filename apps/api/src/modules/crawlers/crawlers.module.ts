import { Module } from '@nestjs/common'

import { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'
import { CrawlerController } from '@/modules/crawlers/presentation/controllers/crawler.controller'
import { ScheduledCrawlService } from '@/modules/crawlers/presentation/schedulers/scheduled-crawl.service'

/**
 * Crawlers: runs the feeds published by the scholarship and visa-pathways
 * contexts in the background and reports their progress.
 */
@Module({
  controllers: [CrawlerController],
  providers: [TriggerCrawlUseCase, ScheduledCrawlService],
})
export class CrawlersModule {}
