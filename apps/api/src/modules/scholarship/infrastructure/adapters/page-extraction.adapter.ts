import { createHash } from 'node:crypto'

import { Inject, Injectable } from '@nestjs/common'

import {
  CRAWLER_LOG_REPOSITORY,
  CrawlStatus,
} from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { PAGE_FETCHER } from '@/modules/scholarship/application/ports/page-fetcher.port'
import { firstSuccessful } from '@/modules/scholarship/infrastructure/llm/fallback-llm-extractor'
import { LLM_CLIENTS } from '@/modules/scholarship/infrastructure/llm/llm-extractor.factory'

import type { CrawlerLogRepository } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import type { LlmProviderName } from '@/modules/scholarship/application/ports/llm-extractor.port'
import type { PageFetcher } from '@/modules/scholarship/application/ports/page-fetcher.port'
import type { OpenAiCompatibleClient } from '@/modules/scholarship/infrastructure/llm/openai-compatible.client'
import type {
  ExtractionTask,
  PageExtractionPort,
  PageExtractionResult,
} from '@/shared-kernel/application/ports/page-extraction.port'

type Outcome = Omit<PageExtractionResult, 'targetUrl' | 'runDurationMs' | 'providerUsed'> & {
  providerUsed: LlmProviderName | null
  contentHash: string | null
}

/** Lets other contexts reuse the crawler, the provider fallback chain and the crawler log. */
@Injectable()
export class PageExtractionAdapter implements PageExtractionPort {
  constructor(
    @Inject(PAGE_FETCHER) private readonly pageFetcher: PageFetcher,
    @Inject(LLM_CLIENTS) private readonly clients: OpenAiCompatibleClient[],
    @Inject(CRAWLER_LOG_REPOSITORY) private readonly crawlerLogRepository: CrawlerLogRepository,
  ) {}

  async ingest<T>(
    targetUrl: string,
    task: ExtractionTask<T>,
    persist: (data: T) => Promise<number>,
  ): Promise<PageExtractionResult> {
    const startedAt = Date.now()
    const { contentHash, unchanged, ...logged } = await this.#run(targetUrl, task, persist)
    const runDurationMs = Date.now() - startedAt

    await this.crawlerLogRepository.record({ targetUrl, contentHash, runDurationMs, ...logged })

    return { targetUrl, unchanged, runDurationMs, ...logged }
  }

  async #run<T>(
    targetUrl: string,
    task: ExtractionTask<T>,
    persist: (data: T) => Promise<number>,
  ): Promise<Outcome> {
    let contentHash: string | null = null
    try {
      const page = await this.pageFetcher.fetch(targetUrl)
      contentHash = createHash('sha256').update(page.text).digest('hex')

      const lastHash = await this.crawlerLogRepository.findLastSuccessfulHash(targetUrl)
      if (lastHash === contentHash) {
        return {
          status: CrawlStatus.SUCCESS,
          unchanged: true,
          providerUsed: null,
          recordsIngested: 0,
          contentHash,
          errorDetails: null,
        }
      }

      const { provider, data } = await firstSuccessful(this.clients, targetUrl, (client) =>
        client.extractWith(task, page.text, targetUrl),
      )
      return {
        status: CrawlStatus.SUCCESS,
        unchanged: false,
        providerUsed: provider,
        recordsIngested: await persist(data),
        contentHash,
        errorDetails: null,
      }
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
}
