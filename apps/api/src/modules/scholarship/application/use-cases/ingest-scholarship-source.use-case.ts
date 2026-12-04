import { createHash } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'

import {
  CRAWLER_LOG_REPOSITORY,
  CrawlStatus,
} from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import {
  LLM_EXTRACTOR,
  LlmValidationError,
} from '@/modules/scholarship/application/ports/llm-extractor.port'
import { PAGE_FETCHER } from '@/modules/scholarship/application/ports/page-fetcher.port'
import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import { SOURCE_CATALOG } from '@/modules/scholarship/application/ports/source-catalog.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'
import { curatedEligibility } from '@/modules/scholarship/domain/guides/curated-scholarship-guides'
import { isAggregatorUrl } from '@/modules/scholarship/domain/guides/general-scholarship-guide'
import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'
import { slugify } from '@/modules/scholarship/domain/services/slugify'
import { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

import type { CrawlerLogRepository } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import type {
  ExtractedApplicationGuide,
  ExtractedScholarship,
  ILlmExtractor,
  LlmProviderName,
} from '@/modules/scholarship/application/ports/llm-extractor.port'
import type { PageFetcher } from '@/modules/scholarship/application/ports/page-fetcher.port'
import type { ScholarshipRepository } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type {
  SourceCatalog,
  SourceKind,
} from '@/modules/scholarship/application/ports/source-catalog.port'
import type { UniversityProgramRepository } from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'
import type { ScholarshipDraft } from '@/modules/scholarship/domain/models/scholarship'
import type { CrawlFeed } from '@/shared-kernel/application/ports/crawl-feed.port'

/** Upper bound of pages one feed run takes from a source */
const MAX_FEED_PAGES = 50

export interface IngestResult {
  targetUrl: string
  status: CrawlStatus
  /** True when the page content hash matched the last successful crawl and the LLM was skipped */
  unchanged: boolean
  providerUsed: LlmProviderName | null
  recordsIngested: number
  errorDetails: string | null
  runDurationMs: number
}

export interface IngestOptions {
  /** Extract again even when the page is unchanged, e.g. after the extraction schema grew */
  force?: boolean
}

/**
 * Bump whenever extraction starts returning a new field. It is part of the
 * content hash, so pages crawled under an older version are extracted again
 * instead of being skipped as unchanged.
 */
const EXTRACTION_VERSION = 7

type Outcome = Omit<IngestResult, 'targetUrl' | 'runDurationMs'> & { contentHash: string | null }

@Injectable()
export class IngestScholarshipSourceUseCase {
  constructor(
    @Inject(PAGE_FETCHER) private readonly pageFetcher: PageFetcher,
    @Inject(LLM_EXTRACTOR) private readonly llmExtractor: ILlmExtractor,
    @Inject(SCHOLARSHIP_REPOSITORY) private readonly scholarshipRepository: ScholarshipRepository,
    @Inject(UNIVERSITY_PROGRAM_REPOSITORY)
    private readonly programRepository: UniversityProgramRepository,
    @Inject(CRAWLER_LOG_REPOSITORY) private readonly crawlerLogRepository: CrawlerLogRepository,
    @Inject(SOURCE_CATALOG) private readonly sourceCatalog: SourceCatalog,
  ) {}

  /** Ingest one source page. Never throws: every outcome is returned and logged. */
  async execute(targetUrl: string, options: IngestOptions = {}): Promise<IngestResult> {
    const startedAt = Date.now()
    const outcome = await this.#ingest(targetUrl, options.force ?? false)
    const runDurationMs = Date.now() - startedAt
    const { contentHash, unchanged, ...logged } = outcome

    await this.crawlerLogRepository.record({ targetUrl, contentHash, runDurationMs, ...logged })

    return { targetUrl, unchanged, runDurationMs, ...logged }
  }

  /** Ingest every URL of a source, one page at a time to stay under provider rate limits. */
  async executeForSource(source: SourceKind, limit: number): Promise<IngestResult[]> {
    return this.executeMany(await this.listSourceUrls(source, limit))
  }

  listSourceUrls(source: SourceKind, limit: number): Promise<string[]> {
    return this.sourceCatalog.listUrls(source, limit)
  }

  /** Publishes a source as a feed the crawlers context can run page by page. */
  asFeed(source: SourceKind): CrawlFeed {
    return {
      listUrls: (limit = MAX_FEED_PAGES) => this.listSourceUrls(source, limit),
      ingest: (url) => this.execute(url),
    }
  }

  async executeMany(urls: string[], options: IngestOptions = {}): Promise<IngestResult[]> {
    const results: IngestResult[] = []
    for (const url of urls) {
      results.push(await this.execute(url, options))
    }
    return results
  }

  async #ingest(targetUrl: string, force: boolean): Promise<Outcome> {
    let contentHash: string | null = null
    try {
      const page = await this.pageFetcher.fetch(targetUrl)
      contentHash = createHash('sha256').update(`${EXTRACTION_VERSION}\n${page.text}`).digest('hex')
      const crawledAt = new Date()

      const lastHash = await this.crawlerLogRepository.findLastSuccessfulHash(targetUrl)
      if (!force && lastHash === contentHash) {
        await this.scholarshipRepository.touchSource(targetUrl, crawledAt)
        return success({ contentHash, unchanged: true, providerUsed: null, recordsIngested: 0 })
      }

      const extraction = await this.llmExtractor.extract(page.text, targetUrl)
      const drafts = await Promise.all(
        dedupeBySlug(
          extraction.scholarships.map((item) => toDraft(item, targetUrl, contentHash!, crawledAt)),
        ).map(async (draft) => ({ draft, programIds: await this.#eligibleProgramIds(draft) })),
      )
      // A page that yields nothing (moved, restructured, not a scholarship) must
      // not erase what an earlier crawl of the same URL found.
      const recordsIngested =
        drafts.length > 0 ? await this.scholarshipRepository.replaceForSource(targetUrl, drafts) : 0

      return success({
        contentHash,
        unchanged: false,
        providerUsed: extraction.provider,
        recordsIngested,
      })
    } catch (error) {
      return {
        status: error instanceof LlmValidationError ? CrawlStatus.PARSE_ERROR : CrawlStatus.FAILED,
        unchanged: false,
        providerUsed: null,
        recordsIngested: 0,
        contentHash,
        errorDetails: error instanceof Error ? error.message : String(error),
      }
    }
  }

  /**
   * Government scholarships are tenable at any program of the host country,
   * so they are linked to every known program there with a matching degree
   * and, when the scholarship is limited to some fields, a matching field.
   * Other providers are tied to specific institutions the page does not
   * reliably identify, so they are left unmapped.
   */
  async #eligibleProgramIds(draft: ScholarshipDraft): Promise<string[]> {
    if (draft.provider !== ScholarshipProvider.GOVERNMENT) return []
    return this.programRepository.findIdsByCountryAndDegrees(
      draft.countryCode,
      draft.degreeLevels,
      draft.fieldsOfStudy,
    )
  }
}

function success(outcome: Omit<Outcome, 'status' | 'errorDetails'>): Outcome {
  return { status: CrawlStatus.SUCCESS, errorDetails: null, ...outcome }
}

function dedupeBySlug(drafts: ScholarshipDraft[]): ScholarshipDraft[] {
  return [...new Map(drafts.map((draft) => [draft.slug, draft])).values()]
}

function toDraft(
  item: ExtractedScholarship,
  sourceUrl: string,
  sourceHash: string,
  crawledAt: Date,
): ScholarshipDraft {
  const curated = curatedEligibility(item.countryCode, item.title)

  return {
    slug: slugify(item.title),
    title: item.title,
    provider: item.provider,
    countryCode: item.countryCode,
    description: item.description,
    fundingType: item.fundingType,
    currency: item.currency,
    degreeLevels: item.degreeLevels,
    fieldsOfStudy: item.fieldsOfStudy,
    applicationGuide: item.applicationGuide && toGuide(item.applicationGuide, sourceUrl, crawledAt),
    coverage: {
      coversTuition: item.coversTuition,
      tuitionCoveragePercent: item.tuitionCoveragePercent,
      annualTuitionWaiverCap: item.annualTuitionWaiverCap,
      coversAccommodation: item.coversAccommodation,
      monthlyStipendAmount: item.monthlyStipendAmount,
      monthlyStipendByDegree: item.monthlyStipendByDegree,
      coversHealthInsurance: item.coversHealthInsurance,
      coversAirfare: item.coversAirfare,
    },
    applicationStart: item.applicationStart ? new Date(item.applicationStart) : null,
    deadline: item.deadline ? new Date(item.deadline) : null,
    intakeYear: item.intakeYear,
    intakeSemester: item.intakeSemester,
    requiresNomination: item.requiresNomination,
    eligibility: EligibilityThresholds.create({
      minGpa: item.minGpa,
      gpaScale: item.gpaScale,
      minIelts: item.minIelts,
      minToefl: item.minToefl,
      minWorkExpYears: item.minWorkExpYears,
      maxAge: item.maxAge,
      // Rules checked by hand outrank what the model read off the page
      ...curated,
      valuesWorkExperience:
        item.valuesWorkExperience ||
        item.minWorkExpYears !== null ||
        curated?.minWorkExpYears !== undefined,
    }),
    sourceUrl,
    sourceHash,
    lastCrawledAt: crawledAt,
  }
}

function toGuide(
  guide: ExtractedApplicationGuide,
  sourceUrl: string,
  crawledAt: Date,
): ApplicationGuide {
  const host = new URL(sourceUrl).hostname
  return {
    origin: GuideOrigin.EXTRACTED,
    timeline: guide.timeline,
    applyAt: guide.applyUrl ? { label: 'Trang nộp hồ sơ', url: guide.applyUrl } : null,
    steps: guide.steps.map((step) => ({
      ...step,
      duration: null,
      cost: null,
      tips: [],
      link: null,
    })),
    documents: guide.documents.map((document) => ({ ...document, required: true })),
    sources: [{ label: host, url: sourceUrl, official: !isAggregatorUrl(sourceUrl) }],
    reviewedAt: crawledAt.toISOString().slice(0, 10),
  }
}
