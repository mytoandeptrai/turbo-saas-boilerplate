import { Inject, Injectable } from '@nestjs/common'

import { LABOR_PROGRAM_EXTRACTION_TASK } from '@/modules/labor-export/application/ports/labor-extraction.port'
import { LABOR_PROGRAM_REPOSITORY } from '@/modules/labor-export/application/ports/labor-repositories.port'
import { LABOR_PROGRAM_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'
import { PAGE_EXTRACTION_PORT } from '@/shared-kernel/application/ports/page-extraction.port'

import type { LaborProgramExtractionTask } from '@/modules/labor-export/application/ports/labor-extraction.port'
import type { LaborProgramRepository } from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { CrawlFeedPageResult } from '@/shared-kernel/application/ports/crawl-feed.port'
import type { PageExtractionPort } from '@/shared-kernel/application/ports/page-extraction.port'

/** Reads the catalogued programme pages through the shared LLM pipeline and upserts them by slug. */
@Injectable()
export class IngestLaborProgramsUseCase {
  constructor(
    @Inject(PAGE_EXTRACTION_PORT) private readonly pageExtraction: PageExtractionPort,
    @Inject(LABOR_PROGRAM_EXTRACTION_TASK) private readonly task: LaborProgramExtractionTask,
    @Inject(LABOR_PROGRAM_REPOSITORY) private readonly repository: LaborProgramRepository,
  ) {}

  listUrls(): string[] {
    return LABOR_PROGRAM_SOURCES.map((source) => source.url)
  }

  /** Never throws. */
  async execute(url: string): Promise<CrawlFeedPageResult> {
    const source = LABOR_PROGRAM_SOURCES.find((candidate) => candidate.url === url)
    if (!source) {
      return {
        status: 'FAILED',
        recordsIngested: 0,
        errorDetails: 'Not a catalogued labor programme page',
      }
    }
    return this.pageExtraction.ingest(url, this.task, async (extracted) => {
      await this.repository.upsert({
        ...extracted,
        slug: source.slug,
        country: source.country,
        name: source.name,
        programType: source.programType,
        operator: source.operator ?? extracted.operator,
        sourceUrl: url,
        sourceType: source.sourceType,
      })
      return 1
    })
  }
}
