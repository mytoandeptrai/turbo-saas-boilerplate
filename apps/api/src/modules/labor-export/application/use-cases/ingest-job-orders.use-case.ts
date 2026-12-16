import { Inject, Injectable } from '@nestjs/common'

import { JOB_ORDER_LISTING } from '@/modules/labor-export/application/ports/job-order-listing.port'
import { JOB_ORDER_EXTRACTION_TASK } from '@/modules/labor-export/application/ports/labor-extraction.port'
import { LABOR_JOB_ORDER_REPOSITORY } from '@/modules/labor-export/application/ports/labor-repositories.port'
import { JOB_ORDER_SOURCES } from '@/modules/labor-export/application/ports/labor-source-catalog'
import { PAGE_EXTRACTION_PORT } from '@/shared-kernel/application/ports/page-extraction.port'

import type { JobOrderListing } from '@/modules/labor-export/application/ports/job-order-listing.port'
import type { JobOrderExtractionTask } from '@/modules/labor-export/application/ports/labor-extraction.port'
import type { LaborJobOrderRepository } from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { CrawlFeedPageResult } from '@/shared-kernel/application/ports/crawl-feed.port'
import type { PageExtractionPort } from '@/shared-kernel/application/ports/page-extraction.port'

/** Orders taken from each source per run unless the run asks for another number */
export const DEFAULT_ORDERS_PER_SOURCE = 5

/**
 * Stores a short factual summary of each job order with a link back to the
 * page it came from; the full listing stays on its source.
 */
/** Lowercase letters and digits only, accents removed. */
function bare(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replaceAll(/[^a-z\d]/g, '')
}

/** A listing site naming itself is not a sending company that a registry could hold. */
function sendingCompany(name: string | null, siteName: string): string | null {
  if (!name) return null
  return bare(name).includes(bare(siteName.replace(/\.[a-z.]+$/i, ''))) ? null : name
}

@Injectable()
export class IngestJobOrdersUseCase {
  constructor(
    @Inject(JOB_ORDER_LISTING) private readonly listing: JobOrderListing,
    @Inject(PAGE_EXTRACTION_PORT) private readonly pageExtraction: PageExtractionPort,
    @Inject(JOB_ORDER_EXTRACTION_TASK) private readonly task: JobOrderExtractionTask,
    @Inject(LABOR_JOB_ORDER_REPOSITORY) private readonly repository: LaborJobOrderRepository,
  ) {}

  /** Newest order pages of every source; fails only when no source can be listed. */
  async listUrls(perSource: number = DEFAULT_ORDERS_PER_SOURCE): Promise<string[]> {
    const urls: string[] = []
    const failures: string[] = []
    for (const source of JOB_ORDER_SOURCES) {
      try {
        urls.push(...(await this.listing.list(source, perSource)))
      } catch (error) {
        failures.push(`${source.name}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    if (urls.length === 0 && failures.length > 0) throw new Error(failures.join('; '))
    return urls
  }

  /** Never throws. */
  async execute(url: string): Promise<CrawlFeedPageResult> {
    const source = JOB_ORDER_SOURCES.find((candidate) => candidate.linkPattern.test(url))
    if (!source) {
      return { status: 'FAILED', recordsIngested: 0, errorDetails: 'Not a known job-order source' }
    }
    const result = await this.pageExtraction.ingest(url, this.task, async (extracted) => {
      if (!extracted.isJobOrder) return 0
      const country = source.country ?? extracted.country
      if (!extracted.title || !country) {
        throw new Error('The page does not state the job title and country')
      }
      await this.repository.upsert({
        sourceUrl: url,
        sourceName: source.name,
        sourceType: source.sourceType,
        title: extracted.title,
        country,
        industry: extracted.industry,
        location: extracted.location,
        openings: extracted.openings,
        salary: extracted.salary,
        minAge: extracted.minAge,
        maxAge: extracted.maxAge,
        gender: extracted.gender,
        contractDuration: extracted.contractDuration,
        employer: extracted.employer,
        agencyName: source.agencyName ?? sendingCompany(extracted.agencyName, source.name),
        // Listings often give one date only; it is then the interview, not a deadline
        deadline: extracted.deadline === extracted.interviewDate ? null : extracted.deadline,
        interviewDate: extracted.interviewDate,
        summary: extracted.summary ?? '',
      })
      return 1
    })
    // An unchanged page skips extraction, yet the order is still on its source
    if (result.status === 'SUCCESS' && result.unchanged) await this.repository.markSeen(url)
    return result
  }
}
