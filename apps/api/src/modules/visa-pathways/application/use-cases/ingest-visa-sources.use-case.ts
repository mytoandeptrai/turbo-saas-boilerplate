import { Inject, Injectable } from '@nestjs/common'

import { CURRENCY_CONVERTER } from '@/modules/visa-pathways/application/ports/currency-converter.port'
import { VISA_EXTRACTION_TASK } from '@/modules/visa-pathways/application/ports/visa-extraction.port'
import { VISA_PATHWAY_REPOSITORY } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import { VISA_SOURCES } from '@/modules/visa-pathways/application/ports/visa-source-catalog'
import { PAGE_EXTRACTION_PORT } from '@/shared-kernel/application/ports/page-extraction.port'

import type { CurrencyConverter } from '@/modules/visa-pathways/application/ports/currency-converter.port'
import type {
  ExtractedVisaPathway,
  VisaExtractionTask,
} from '@/modules/visa-pathways/application/ports/visa-extraction.port'
import type { VisaPathwayRepository } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'
import type { VisaSource } from '@/modules/visa-pathways/application/ports/visa-source-catalog'
import type { VisaPathwayDraft } from '@/modules/visa-pathways/domain/models/visa-pathway'
import type {
  PageExtractionPort,
  PageExtractionResult,
} from '@/shared-kernel/application/ports/page-extraction.port'

/**
 * Parses official visa pages into pathways through the shared LLM pipeline
 * (Gemini first, DeepSeek as fallback) and upserts them by country + subclass.
 */
@Injectable()
export class IngestVisaSourcesUseCase {
  constructor(
    @Inject(PAGE_EXTRACTION_PORT) private readonly pageExtraction: PageExtractionPort,
    @Inject(VISA_EXTRACTION_TASK) private readonly task: VisaExtractionTask,
    @Inject(VISA_PATHWAY_REPOSITORY) private readonly repository: VisaPathwayRepository,
    @Inject(CURRENCY_CONVERTER) private readonly currencyConverter: CurrencyConverter,
  ) {}

  /** The seed pages, or the single page given. */
  listUrls(url?: string): string[] {
    return url ? [url] : VISA_SOURCES.map((source) => source.url)
  }

  /** One page at a time to stay under provider rate limits. Never throws. */
  async executeMany(urls: string[]): Promise<PageExtractionResult[]> {
    const results: PageExtractionResult[] = []
    for (const url of urls) {
      results.push(await this.execute(url))
    }
    return results
  }

  execute(url: string): Promise<PageExtractionResult> {
    const source = VISA_SOURCES.find((candidate) => candidate.url === url)
    return this.pageExtraction.ingest(url, this.task, async (extracted) => {
      await this.repository.upsert(await this.#toDraft(extracted, url, source))
      return 1
    })
  }

  async #toDraft(
    extracted: ExtractedVisaPathway,
    url: string,
    source: VisaSource | undefined,
  ): Promise<VisaPathwayDraft> {
    const { financialProofAmount: amount, financialProofCurrency: currency } = extracted
    const financialProof = amount !== null && currency !== null ? { amount, currency } : null
    let financialProofMinVnd: number | null = null
    if (financialProof) {
      financialProofMinVnd = await this.currencyConverter.toVnd(amount!, currency!)
      if (financialProofMinVnd === null) {
        throw new Error(`No exchange rate to VND for ${currency}`)
      }
    }

    // A seed page keeps its canonical identity however the model words it
    const country = source?.country ?? extracted.country
    const visaSubclass = source?.visaSubclass ?? extracted.visaSubclass
    const category = source?.category ?? extracted.category
    if (!country || !visaSubclass || !category) {
      throw new Error('The page does not state the visa country, name and category')
    }

    return {
      country,
      visaSubclass,
      category,
      minAge: extracted.minAge,
      maxAge: extracted.maxAge,
      educationMin: extracted.educationMin,
      englishRequirement: extracted.englishRequirement,
      financialProofMinVnd,
      financialProof,
      financialProofAlternative: extracted.financialProofAlternative,
      quotaPerYear: extracted.quotaPerYear,
      status: extracted.status,
      officialUrl: source?.officialUrl ?? url,
      summaryMd: extracted.summaryMd,
      processingSteps: source?.stepsAreLocal ? [] : extracted.processingSteps,
    }
  }
}
