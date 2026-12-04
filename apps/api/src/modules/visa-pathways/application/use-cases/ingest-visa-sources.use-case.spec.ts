import { beforeEach, describe, expect, it, vi } from 'vitest'

import { VISA_SOURCES } from '@/modules/visa-pathways/application/ports/visa-source-catalog'
import { IngestVisaSourcesUseCase } from '@/modules/visa-pathways/application/use-cases/ingest-visa-sources.use-case'

import type {
  ExtractedVisaPathway,
  VisaExtractionTask,
} from '@/modules/visa-pathways/application/ports/visa-extraction.port'
import type { PageExtractionPort } from '@/shared-kernel/application/ports/page-extraction.port'

const SEED = VISA_SOURCES[0]!

function extracted(overrides: Partial<ExtractedVisaPathway> = {}): ExtractedVisaPathway {
  return {
    country: 'AU',
    visaSubclass: 'Work and Holiday visa (subclass 462)',
    category: 'WORKING_HOLIDAY',
    minAge: 18,
    maxAge: 30,
    educationMin: null,
    englishRequirement: 'Functional English',
    financialProofAmount: 5000,
    financialProofCurrency: 'AUD',
    financialProofAlternative: null,
    quotaPerYear: null,
    status: 'BALLOT_SYSTEM',
    summaryMd: 'A summary.',
    processingSteps: ['Register for the ballot'],
    ...overrides,
  }
}

describe('ingestVisaSourcesUseCase', () => {
  const task: VisaExtractionTask = { systemPrompt: 'prompt', parse: vi.fn() }
  const repository = { findAll: vi.fn(), findById: vi.fn(), findBySlug: vi.fn(), upsert: vi.fn() }
  const currencyConverter = { toVnd: vi.fn() }
  let page: ExtractedVisaPathway
  const pageExtraction: PageExtractionPort = {
    // Stands in for the pipeline: hands the "extracted" page to the persist callback
    ingest: vi.fn(async (targetUrl, _task, persist) => {
      const recordsIngested = await (persist as (data: ExtractedVisaPathway) => Promise<number>)(
        page,
      )
      return {
        targetUrl,
        status: 'SUCCESS',
        providerUsed: 'GEMINI',
        recordsIngested,
        errorDetails: null,
        runDurationMs: 1,
        unchanged: false,
      }
    }) as PageExtractionPort['ingest'],
  }
  const useCase = new IngestVisaSourcesUseCase(pageExtraction, task, repository, currencyConverter)

  beforeEach(() => {
    vi.clearAllMocks()
    page = extracted()
    currencyConverter.toVnd.mockResolvedValue(87_500_000)
  })

  it('lists every seed page, or only the one given', () => {
    expect(useCase.listUrls()).toHaveLength(VISA_SOURCES.length)
    expect(useCase.listUrls('https://example.org/visa')).toEqual(['https://example.org/visa'])
  })

  it('upserts a seed page under its canonical identity', async () => {
    const result = await useCase.execute(SEED.url)

    expect(result.recordsIngested).toBe(1)
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        country: 'AU',
        visaSubclass: '462 - Work and Holiday',
        category: 'WORKING_HOLIDAY',
        officialUrl: SEED.url,
        financialProofMinVnd: 87_500_000,
        financialProof: { amount: 5000, currency: 'AUD' },
        processingSteps: ['Register for the ballot'],
      }),
    )
  })

  it('keeps the extracted identity for a page outside the seed list', async () => {
    await useCase.execute('https://example.org/visa')
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ visaSubclass: 'Work and Holiday visa (subclass 462)' }),
    )
  })

  it('drops the steps of a page that describes one post abroad', async () => {
    const korea = VISA_SOURCES.find((source) => source.stepsAreLocal)!
    page = extracted({ country: null, visaSubclass: null, category: null })
    await useCase.execute(korea.url)
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ country: 'KR', processingSteps: [] }),
    )
  })

  it('uses the seed identity when the page states none', async () => {
    page = extracted({ country: null, visaSubclass: null, category: null })
    await useCase.execute(SEED.url)
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ country: 'AU', visaSubclass: '462 - Work and Holiday' }),
    )
  })

  it('refuses an unknown page that states no identity', async () => {
    page = extracted({ visaSubclass: null })
    await expect(useCase.execute('https://example.org/visa')).rejects.toThrow(
      'does not state the visa country, name and category',
    )
  })

  it('leaves the proof of funds unset when the page states none', async () => {
    page = extracted({ financialProofAmount: null, financialProofCurrency: null })
    await useCase.execute(SEED.url)

    expect(currencyConverter.toVnd).not.toHaveBeenCalled()
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ financialProofMinVnd: null, financialProof: null }),
    )
  })

  it('refuses to store an amount it cannot convert to VND', async () => {
    currencyConverter.toVnd.mockResolvedValue(null)
    await expect(useCase.execute(SEED.url)).rejects.toThrow('No exchange rate to VND for AUD')
    expect(repository.upsert).not.toHaveBeenCalled()
  })

  it('ingests pages one after another', async () => {
    const results = await useCase.executeMany([SEED.url, VISA_SOURCES[1]!.url])
    expect(results).toHaveLength(2)
    expect(repository.upsert).toHaveBeenCalledTimes(2)
  })
})
