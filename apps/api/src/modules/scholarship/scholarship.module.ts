import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { CRAWLER_LOG_REPOSITORY } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import { EXCHANGE_RATE_PROVIDER } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import { LLM_EXTRACTOR } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { PAGE_FETCHER } from '@/modules/scholarship/application/ports/page-fetcher.port'
import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import { SOURCE_CATALOG } from '@/modules/scholarship/application/ports/source-catalog.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import { CalculateNetCostUseCase } from '@/modules/scholarship/application/use-cases/calculate-net-cost.use-case'
import { IngestScholarshipSourceUseCase } from '@/modules/scholarship/application/use-cases/ingest-scholarship-source.use-case'
import { SearchProgramsUseCase } from '@/modules/scholarship/application/use-cases/search-programs.use-case'
import { SearchScholarshipsUseCase } from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'
import { PrismaExchangeRateProvider } from '@/modules/scholarship/infrastructure/adapters/prisma-exchange-rate.provider'
import { HttpPageFetcher } from '@/modules/scholarship/infrastructure/crawler/http-page-fetcher'
import { HttpSourceCatalog } from '@/modules/scholarship/infrastructure/crawler/source-catalog'
import { createLlmExtractor } from '@/modules/scholarship/infrastructure/llm/llm-extractor.factory'
import { CrawlerLogRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/crawler-log.repository'
import { ScholarshipRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/scholarship.repository'
import { UniversityProgramRepositoryImpl } from '@/modules/scholarship/infrastructure/repositories/university-program.repository'
import { ProgramController } from '@/modules/scholarship/presentation/controllers/program.controller'
import { ScholarshipController } from '@/modules/scholarship/presentation/controllers/scholarship.controller'

/**
 * Scholarship Module
 *
 * Study-abroad intelligence: scholarship and program search, true net cost
 * calculation, and LLM-backed ingestion of scholarship source pages.
 */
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
    { provide: LLM_EXTRACTOR, useFactory: createLlmExtractor, inject: [ConfigService] },
  ],
})
export class ScholarshipModule {}
