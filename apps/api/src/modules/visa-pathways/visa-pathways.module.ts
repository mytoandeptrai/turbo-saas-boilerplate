import { Global, Module } from '@nestjs/common'

import { CURRENCY_CONVERTER } from '@/modules/visa-pathways/application/ports/currency-converter.port'
import { VISA_EXTRACTION_TASK } from '@/modules/visa-pathways/application/ports/visa-extraction.port'
import { VISA_PATHWAY_REPOSITORY } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import { IngestVisaSourcesUseCase } from '@/modules/visa-pathways/application/use-cases/ingest-visa-sources.use-case'
import { MatchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/match-visa-pathways.use-case'
import { SearchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/search-visa-pathways.use-case'
import { PrismaCurrencyConverter } from '@/modules/visa-pathways/infrastructure/adapters/prisma-currency-converter'
import { visaExtractionTask } from '@/modules/visa-pathways/infrastructure/llm/visa-extraction.schema'
import { VisaPathwayRepositoryImpl } from '@/modules/visa-pathways/infrastructure/repositories/visa-pathway.repository'
import { VisaPathwayController } from '@/modules/visa-pathways/presentation/controllers/visa-pathway.controller'
import { VISA_FEED } from '@/shared-kernel/application/ports/crawl-feed.port'

import type { CrawlFeed } from '@/shared-kernel/application/ports/crawl-feed.port'

/**
 * Visa pathways: public search and profile matching over official visa
 * routes, ingested through the shared page-extraction pipeline.
 */
@Global() // @global-approved: publishes VISA_FEED for the crawlers context to run
@Module({
  controllers: [VisaPathwayController],
  providers: [
    SearchVisaPathwaysUseCase,
    MatchVisaPathwaysUseCase,
    IngestVisaSourcesUseCase,
    { provide: VISA_PATHWAY_REPOSITORY, useClass: VisaPathwayRepositoryImpl },
    { provide: CURRENCY_CONVERTER, useClass: PrismaCurrencyConverter },
    { provide: VISA_EXTRACTION_TASK, useValue: visaExtractionTask },
    {
      provide: VISA_FEED,
      useFactory: (ingest: IngestVisaSourcesUseCase): CrawlFeed => ({
        listUrls: () => Promise.resolve(ingest.listUrls()),
        ingest: (url) => ingest.execute(url),
      }),
      inject: [IngestVisaSourcesUseCase],
    },
  ],
  exports: [VISA_FEED],
})
export class VisaPathwayModule {}
