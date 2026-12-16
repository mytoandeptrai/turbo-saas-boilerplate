import { Global, Module } from '@nestjs/common'

import { AGENCY_REGISTRY_READER } from '@/modules/labor-export/application/ports/agency-registry.port'
import { JOB_ORDER_LISTING } from '@/modules/labor-export/application/ports/job-order-listing.port'
import {
  JOB_ORDER_EXTRACTION_TASK,
  LABOR_PROGRAM_EXTRACTION_TASK,
} from '@/modules/labor-export/application/ports/labor-extraction.port'
import {
  LABOR_AGENCY_REPOSITORY,
  LABOR_JOB_ORDER_REPOSITORY,
  LABOR_PROGRAM_REPOSITORY,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import { IngestJobOrdersUseCase } from '@/modules/labor-export/application/use-cases/ingest-job-orders.use-case'
import { IngestLaborProgramsUseCase } from '@/modules/labor-export/application/use-cases/ingest-labor-programs.use-case'
import { SearchLaborUseCase } from '@/modules/labor-export/application/use-cases/search-labor.use-case'
import { SyncLaborAgenciesUseCase } from '@/modules/labor-export/application/use-cases/sync-labor-agencies.use-case'
import { HttpJobOrderListing } from '@/modules/labor-export/infrastructure/adapters/http-job-order-listing'
import { OtitAgencyRegistry } from '@/modules/labor-export/infrastructure/adapters/otit-agency-registry'
import {
  jobOrderExtractionTask,
  laborProgramExtractionTask,
} from '@/modules/labor-export/infrastructure/llm/labor-extraction.schema'
import { LaborAgencyRepositoryImpl } from '@/modules/labor-export/infrastructure/repositories/labor-agency.repository'
import { LaborJobOrderRepositoryImpl } from '@/modules/labor-export/infrastructure/repositories/labor-job-order.repository'
import { LaborProgramRepositoryImpl } from '@/modules/labor-export/infrastructure/repositories/labor-program.repository'
import { LaborExportController } from '@/modules/labor-export/presentation/controllers/labor-export.controller'
import {
  LABOR_AGENCIES_FEED,
  LABOR_JOB_ORDERS_FEED,
  LABOR_PROGRAMS_FEED,
} from '@/shared-kernel/application/ports/crawl-feed.port'

import type { CrawlFeed } from '@/shared-kernel/application/ports/crawl-feed.port'

/**
 * Overseas employment information: programmes, job orders and a registry of
 * sending organisations. Read-only for the public; it publishes its crawl
 * feeds for the crawlers context.
 */
@Global() // @global-approved: publishes the labor feeds for the crawlers context to run
@Module({
  controllers: [LaborExportController],
  providers: [
    SearchLaborUseCase,
    IngestLaborProgramsUseCase,
    IngestJobOrdersUseCase,
    SyncLaborAgenciesUseCase,
    { provide: LABOR_PROGRAM_REPOSITORY, useClass: LaborProgramRepositoryImpl },
    { provide: LABOR_JOB_ORDER_REPOSITORY, useClass: LaborJobOrderRepositoryImpl },
    { provide: LABOR_AGENCY_REPOSITORY, useClass: LaborAgencyRepositoryImpl },
    { provide: JOB_ORDER_LISTING, useClass: HttpJobOrderListing },
    { provide: AGENCY_REGISTRY_READER, useClass: OtitAgencyRegistry },
    { provide: LABOR_PROGRAM_EXTRACTION_TASK, useValue: laborProgramExtractionTask },
    { provide: JOB_ORDER_EXTRACTION_TASK, useValue: jobOrderExtractionTask },
    {
      provide: LABOR_PROGRAMS_FEED,
      useFactory: (ingest: IngestLaborProgramsUseCase): CrawlFeed => ({
        listUrls: () => Promise.resolve(ingest.listUrls()),
        ingest: (url) => ingest.execute(url),
      }),
      inject: [IngestLaborProgramsUseCase],
    },
    {
      provide: LABOR_JOB_ORDERS_FEED,
      useFactory: (ingest: IngestJobOrdersUseCase): CrawlFeed => ({
        listUrls: (limit) => ingest.listUrls(limit),
        ingest: (url) => ingest.execute(url),
      }),
      inject: [IngestJobOrdersUseCase],
    },
    {
      provide: LABOR_AGENCIES_FEED,
      useFactory: (sync: SyncLaborAgenciesUseCase): CrawlFeed => ({
        listUrls: () => Promise.resolve(sync.listUrls()),
        ingest: (url) => sync.execute(url),
      }),
      inject: [SyncLaborAgenciesUseCase],
    },
  ],
  exports: [LABOR_PROGRAMS_FEED, LABOR_JOB_ORDERS_FEED, LABOR_AGENCIES_FEED],
})
export class LaborExportModule {}
