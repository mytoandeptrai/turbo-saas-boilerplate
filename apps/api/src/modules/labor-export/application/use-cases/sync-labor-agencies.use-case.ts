import { Inject, Injectable } from '@nestjs/common'

import { AGENCY_REGISTRY_READER } from '@/modules/labor-export/application/ports/agency-registry.port'
import { LABOR_AGENCY_REPOSITORY } from '@/modules/labor-export/application/ports/labor-repositories.port'
import { AGENCY_REGISTRY_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'

import type { AgencyRegistryReader } from '@/modules/labor-export/application/ports/agency-registry.port'
import type { LaborAgencyRepository } from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { CrawlFeedPageResult } from '@/shared-kernel/application/ports/crawl-feed.port'

/** Copies the published registries of approved sending organisations; no LLM involved. */
@Injectable()
export class SyncLaborAgenciesUseCase {
  constructor(
    @Inject(AGENCY_REGISTRY_READER) private readonly reader: AgencyRegistryReader,
    @Inject(LABOR_AGENCY_REPOSITORY) private readonly repository: LaborAgencyRepository,
  ) {}

  listUrls(): string[] {
    return AGENCY_REGISTRY_SOURCES.map((source) => source.url)
  }

  /** Never throws. */
  async execute(url: string): Promise<CrawlFeedPageResult> {
    const source = AGENCY_REGISTRY_SOURCES.find((candidate) => candidate.url === url)
    if (!source) {
      return { status: 'FAILED', recordsIngested: 0, errorDetails: 'Not a known agency registry' }
    }
    try {
      const entries = await this.reader.read(source)
      // An empty read means the file layout changed, not that every approval was withdrawn
      if (entries.length === 0) throw new Error('The registry file yielded no entries')
      const recordsIngested = await this.repository.upsertMany(entries)
      return { status: 'SUCCESS', recordsIngested, errorDetails: null }
    } catch (error) {
      return {
        status: 'FAILED',
        recordsIngested: 0,
        errorDetails: error instanceof Error ? error.message : String(error),
      }
    }
  }
}
