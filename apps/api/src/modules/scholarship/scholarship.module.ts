import { Global, Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { CRAWLER_LOG_REPOSITORY } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import { EXCHANGE_RATE_PROVIDER } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import { LLM_EXTRACTOR } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { PAGE_FETCHER } from '@/modules/scholarship/application/ports/page-fetcher.port'
import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import {
  SOURCE_CATALOG,
  SourceKind,
} from '@/modules/scholarship/application/ports/source-catalog.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import { CalculateNetCostUseCase } from '@/modules/scholarship/application/use-cases/calculate-net-cost.use-case'
import { IngestScholarshipSourceUseCase } from '@/modules/scholarship/application/use-cases/ingest-scholarship-source.use-case'
import { SearchProgramsUseCase } from '@/modules/scholarship/application/use-cases/search-programs.use-case'
import { SearchScholarshipsUseCase } from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'
import { PageExtractionAdapter } from '@/modules/scholarship/infrastructure/adapters/page-extraction.adapter'
import { PrismaExchangeRateProvider } from '@/modules/scholarship/infrastructure/adapters/prisma-exchange-rate.provider'
import { HttpPageFetcher } from '@/modules/scholarship/infrastructure/crawler/http-page-fetcher'
import { HttpSourceCatalog } from '@/modules/scholarship/infrastructure/crawler/source-catalog'
import {
  createLlmClients,
  createLlmExtractor,
  LLM_CLIENTS,
} from '@/modules/scholarship/infrastructure/llm/llm-extractor.factory'
import { CrawlerLogRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/crawler-log.repository'
import { ScholarshipRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/scholarship.repository'
import { UniversityProgramRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/university-program.repository'
import { ProgramController } from '@/modules/scholarship/presentation/controllers/program.controller'
import { ScholarshipController } from '@/modules/scholarship/presentation/controllers/scholarship.controller'
import {
  AGGREGATORS_FEED,
  GOV_SEEDS_FEED,
  SCHOLARS4DEV_FEED,
} from '@/shared-kernel/application/ports/crawl-feed.port'
import { CRAWL_RUN_LOG } from '@/shared-kernel/application/ports/crawl-run-log.port'
import { PAGE_EXTRACTION_PORT } from '@/shared-kernel/application/ports/page-extraction.port'

/**
 * Scholarship Module
 *
 * Study-abroad intelligence: scholarship and program search, true net cost
 * calculation, and LLM-backed ingestion of scholarship source pages.
 */
@Global() // @global-approved: owns the crawler and LLM pipeline; visa-pathways ingests through PAGE_EXTRACTION_PORT, crawlers runs its feeds and run log
@Module({
  controllers: [ScholarshipController, ProgramController],
  providers: [
    SearchScholarshipsUseCase,
    SearchProgramsUseCase,
    CalculateNetCostUseCase,
    IngestScholarshipSourceUseCase,

    { provide: SCHOLARSHIP_REPOSITORY, useClass: ScholarshipRepositoryImpl },
    { provide: UNIVERSITY_PROGRAM_REPOSITORY, useClass: UniversityProgramRepositoryImpl },
    { provide: CRAWLER_LOG_REPOSITORY, useClass: CrawlerLogRepositoryImpl },
    { provide: EXCHANGE_RATE_PROVIDER, useClass: PrismaExchangeRateProvider },
    { provide: PAGE_FETCHER, useClass: HttpPageFetcher },
    { provide: SOURCE_CATALOG, useClass: HttpSourceCatalog },
    { provide: LLM_CLIENTS, useFactory: createLlmClients, inject: [ConfigService] },
    { provide: LLM_EXTRACTOR, useFactory: createLlmExtractor, inject: [LLM_CLIENTS] },
    { provide: PAGE_EXTRACTION_PORT, useClass: PageExtractionAdapter },
    { provide: CRAWL_RUN_LOG, useExisting: CRAWLER_LOG_REPOSITORY },
    {
      provide: GOV_SEEDS_FEED,
      useFactory: (ingest: IngestScholarshipSourceUseCase) => ingest.asFeed(SourceKind.SEEDS),
      inject: [IngestScholarshipSourceUseCase],
    },
    {
      provide: SCHOLARS4DEV_FEED,
      useFactory: (ingest: IngestScholarshipSourceUseCase) =>
        ingest.asFeed(SourceKind.SCHOLARS4DEV),
      inject: [IngestScholarshipSourceUseCase],
    },
    {
      provide: AGGREGATORS_FEED,
      useFactory: (ingest: IngestScholarshipSourceUseCase) => ingest.asFeed(SourceKind.AGGREGATORS),
      inject: [IngestScholarshipSourceUseCase],
    },
  ],
  exports: [
    PAGE_EXTRACTION_PORT,
    CRAWL_RUN_LOG,
    GOV_SEEDS_FEED,
    SCHOLARS4DEV_FEED,
    AGGREGATORS_FEED,
  ],
})
export class ScholarshipModule {}
