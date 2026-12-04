import { createHash } from 'node:crypto'

import { beforeEach, describe, expect, it } from 'vitest'

import { createScholarshipMocks } from '@/__tests__/unit/factories/mock-factory'
import { LlmValidationError } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { IngestScholarshipSourceUseCase } from '@/modules/scholarship/application/use-cases/ingest-scholarship-source.use-case'

import type { ExtractedScholarship } from '@/modules/scholarship/application/ports/llm-extractor.port'

const URL = 'https://example.org/gks'
const PAGE_TEXT = 'Global Korea Scholarship 2027 application guidelines'
const PAGE_HASH = createHash('sha256').update(`7\n${PAGE_TEXT}`).digest('hex')

function extracted(overrides?: Partial<ExtractedScholarship>): ExtractedScholarship {
  return {
    title: 'Global Korea Scholarship (GKS)',
    provider: 'GOVERNMENT',
    countryCode: 'KR',
    description: null,
    fundingType: 'FULL_RIDE',
    currency: 'KRW',
    degreeLevels: ['MASTER', 'PHD'],
    fieldsOfStudy: [],
    applicationGuide: null,
    coversTuition: true,
    tuitionCoveragePercent: 100,
    annualTuitionWaiverCap: null,
    coversAccommodation: false,
    monthlyStipendAmount: 1_000_000,
    monthlyStipendByDegree: {},
    coversHealthInsurance: true,
    coversAirfare: true,
    applicationStart: '2027-02-01',
    deadline: '2027-03-15',
    intakeYear: 2027,
    intakeSemester: 'FALL',
    requiresNomination: true,
    minGpa: 2.64,
    gpaScale: 4,
    minIelts: null,
    minToefl: null,
    minWorkExpYears: null,
    valuesWorkExperience: false,
    maxAge: null,
    ...overrides,
  }
}

describe('ingestScholarshipSourceUseCase', () => {
  let useCase: IngestScholarshipSourceUseCase
  let mocks: ReturnType<typeof createScholarshipMocks>

  beforeEach(() => {
    mocks = createScholarshipMocks()
    useCase = new IngestScholarshipSourceUseCase(
      mocks.pageFetcher,
      mocks.llmExtractor,
      mocks.scholarshipRepository,
      mocks.programRepository,
      mocks.crawlerLogRepository,
      mocks.sourceCatalog,
    )
    mocks.pageFetcher.fetch.mockResolvedValue({ url: URL, text: PAGE_TEXT })
    mocks.crawlerLogRepository.findLastSuccessfulHash.mockResolvedValue(null)
    mocks.crawlerLogRepository.record.mockResolvedValue()
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [extracted()],
    })
    mocks.programRepository.findIdsByCountryAndDegrees.mockResolvedValue(['program-1'])
    mocks.scholarshipRepository.replaceForSource.mockImplementation(
      async (_url, drafts) => drafts.length,
    )
    mocks.scholarshipRepository.touchSource.mockResolvedValue()
  })

  it('extracts, persists and logs a new page', async () => {
    const result = await useCase.execute(URL)

    expect(result).toMatchObject({
      targetUrl: URL,
      status: 'SUCCESS',
      unchanged: false,
      providerUsed: 'GEMINI',
      recordsIngested: 1,
      errorDetails: null,
    })
    expect(mocks.llmExtractor.extract).toHaveBeenCalledWith(PAGE_TEXT, URL)
    expect(mocks.crawlerLogRepository.record).toHaveBeenCalledWith(
      expect.objectContaining({
        targetUrl: URL,
        status: 'SUCCESS',
        providerUsed: 'GEMINI',
        recordsIngested: 1,
        contentHash: PAGE_HASH,
      }),
    )
  })

  it('maps the extraction to a draft carrying the source hash', async () => {
    await useCase.execute(URL)

    const [sourceUrl, drafts] = mocks.scholarshipRepository.replaceForSource.mock.calls[0]!
    const { draft, programIds } = drafts[0]!
    expect(sourceUrl).toBe(URL)
    expect(draft.slug).toBe('global-korea-scholarship-gks')
    expect(draft.sourceHash).toBe(PAGE_HASH)
    expect(draft.deadline).toEqual(new Date('2027-03-15'))
    expect(draft.coverage.monthlyStipendAmount).toBe(1_000_000)
    expect(draft.eligibility.minGpa).toBe(2.64)
    expect(programIds).toEqual(['program-1'])
  })

  it('stores the extracted application guide with its source page', async () => {
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [
        extracted({
          applicationGuide: {
            timeline: 'Mở đơn tháng 2.',
            applyUrl: 'https://example.org/apply',
            steps: [{ title: 'Nộp đơn', detail: 'Nộp trực tuyến.' }],
            documents: [{ name: 'Hộ chiếu', note: null }],
          },
        }),
      ],
    })

    await useCase.execute(URL)

    const drafts = mocks.scholarshipRepository.replaceForSource.mock.calls[0]![1]
    expect(drafts[0]!.draft.applicationGuide).toMatchObject({
      origin: 'EXTRACTED',
      applyAt: { url: 'https://example.org/apply' },
      steps: [{ title: 'Nộp đơn', tips: [], link: null }],
      documents: [{ name: 'Hộ chiếu', required: true }],
      sources: [{ label: 'example.org', url: URL, official: true }],
    })
  })

  it('labels a guide taken from a listing site as unofficial', async () => {
    const listingUrl = 'https://www.scholars4dev.com/some-scholarship/'
    mocks.pageFetcher.fetch.mockResolvedValue({ url: listingUrl, text: PAGE_TEXT })
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [
        extracted({
          applicationGuide: {
            timeline: null,
            applyUrl: null,
            steps: [{ title: 'Nộp đơn', detail: 'Nộp trực tuyến.' }],
            documents: [],
          },
        }),
      ],
    })

    await useCase.execute(listingUrl)

    const drafts = mocks.scholarshipRepository.replaceForSource.mock.calls[0]![1]
    expect(drafts[0]!.draft.applicationGuide?.sources).toEqual([
      { label: 'www.scholars4dev.com', url: listingUrl, official: false },
    ])
  })

  it('links government scholarships to programs of the same country and degrees', async () => {
    await useCase.execute(URL)

    expect(mocks.programRepository.findIdsByCountryAndDegrees).toHaveBeenCalledWith(
      'KR',
      ['MASTER', 'PHD'],
      [],
    )
  })

  it('links a field-restricted scholarship only to programs in its fields', async () => {
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [extracted({ fieldsOfStudy: ['IT', 'ENGINEERING'] })],
    })

    await useCase.execute(URL)

    expect(mocks.programRepository.findIdsByCountryAndDegrees).toHaveBeenCalledWith(
      'KR',
      ['MASTER', 'PHD'],
      ['IT', 'ENGINEERING'],
    )
  })

  it('leaves non-government scholarships unmapped', async () => {
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [extracted({ provider: 'UNIVERSITY' })],
    })

    await useCase.execute(URL)

    const drafts = mocks.scholarshipRepository.replaceForSource.mock.calls[0]![1]
    expect(drafts[0]!.programIds).toEqual([])
    expect(mocks.programRepository.findIdsByCountryAndDegrees).not.toHaveBeenCalled()
  })

  it('collapses scholarships that share a slug', async () => {
    mocks.llmExtractor.extract.mockResolvedValue({
      provider: 'GEMINI',
      scholarships: [extracted(), extracted({ description: 'duplicate' })],
    })

    const result = await useCase.execute(URL)

    expect(result.recordsIngested).toBe(1)
  })

  it('keeps previously ingested scholarships when the page yields none', async () => {
    mocks.llmExtractor.extract.mockResolvedValue({ provider: 'GEMINI', scholarships: [] })

    const result = await useCase.execute(URL)

    expect(result).toMatchObject({ status: 'SUCCESS', recordsIngested: 0 })
    expect(mocks.scholarshipRepository.replaceForSource).not.toHaveBeenCalled()
  })

  it('skips the LLM when the content hash matches the last successful crawl', async () => {
    mocks.crawlerLogRepository.findLastSuccessfulHash.mockResolvedValue(PAGE_HASH)

    const result = await useCase.execute(URL)

    expect(result).toMatchObject({
      status: 'SUCCESS',
      unchanged: true,
      providerUsed: null,
      recordsIngested: 0,
    })
    expect(mocks.llmExtractor.extract).not.toHaveBeenCalled()
    expect(mocks.scholarshipRepository.replaceForSource).not.toHaveBeenCalled()
    expect(mocks.scholarshipRepository.touchSource).toHaveBeenCalledWith(URL, expect.any(Date))
  })

  it('re-extracts an unchanged page when forced', async () => {
    mocks.crawlerLogRepository.findLastSuccessfulHash.mockResolvedValue(PAGE_HASH)

    const result = await useCase.execute(URL, { force: true })

    expect(result.unchanged).toBe(false)
    expect(mocks.llmExtractor.extract).toHaveBeenCalled()
  })

  it('re-extracts an unchanged page last crawled by an older extraction version', async () => {
    mocks.crawlerLogRepository.findLastSuccessfulHash.mockResolvedValue(
      createHash('sha256').update(PAGE_TEXT).digest('hex'),
    )

    const result = await useCase.execute(URL)

    expect(result.unchanged).toBe(false)
    expect(mocks.llmExtractor.extract).toHaveBeenCalled()
  })

  it('re-extracts when the content hash changed', async () => {
    mocks.crawlerLogRepository.findLastSuccessfulHash.mockResolvedValue('0'.repeat(64))

    const result = await useCase.execute(URL)

    expect(result.unchanged).toBe(false)
    expect(mocks.llmExtractor.extract).toHaveBeenCalledOnce()
  })

  it('logs FAILED without a hash when the page cannot be fetched', async () => {
    mocks.pageFetcher.fetch.mockRejectedValue(new Error('HTTP 503'))

    const result = await useCase.execute(URL)

    expect(result).toMatchObject({ status: 'FAILED', errorDetails: 'HTTP 503' })
    expect(mocks.crawlerLogRepository.record).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'FAILED', contentHash: null, recordsIngested: 0 }),
    )
    expect(mocks.llmExtractor.extract).not.toHaveBeenCalled()
  })

  it('logs PARSE_ERROR when the model output fails validation', async () => {
    mocks.llmExtractor.extract.mockRejectedValue(new LlmValidationError('countryCode: invalid'))

    const result = await useCase.execute(URL)

    expect(result).toMatchObject({ status: 'PARSE_ERROR', errorDetails: 'countryCode: invalid' })
    expect(mocks.scholarshipRepository.replaceForSource).not.toHaveBeenCalled()
  })

  it('logs FAILED when every provider is unavailable', async () => {
    mocks.llmExtractor.extract.mockRejectedValue(new Error('DEEPSEEK: HTTP 429'))

    const result = await useCase.execute(URL)

    expect(result).toMatchObject({ status: 'FAILED', providerUsed: null })
  })

  it('ingests every URL of a source in order and keeps going after a failure', async () => {
    mocks.sourceCatalog.listUrls.mockResolvedValue(['https://a.example', 'https://b.example'])
    mocks.pageFetcher.fetch
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce({ url: 'https://b.example', text: PAGE_TEXT })

    const results = await useCase.executeForSource('SEEDS', 5)

    expect(mocks.sourceCatalog.listUrls).toHaveBeenCalledWith('SEEDS', 5)
    expect(results.map((result) => [result.targetUrl, result.status])).toEqual([
      ['https://a.example', 'FAILED'],
      ['https://b.example', 'SUCCESS'],
    ])
  })
})
