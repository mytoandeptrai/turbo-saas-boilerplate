import { Module } from '@nestjs/common'

import { TriggerCrawlUseCase } from '@/modules/crawlers/application/use-cases/trigger-crawl.use-case'
import { CrawlerController } from '@/modules/crawlers/presentation/controllers/crawler.controller'

/**
 * Crawlers: runs the feeds published by the scholarship and visa-pathways
 * contexts in the background and reports their progress.
 */
@Module({
  controllers: [CrawlerController],
  providers: [TriggerCrawlUseCase],
})
export class CrawlersModule {}
