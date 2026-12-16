import { beforeEach, describe, expect, it, vi } from 'vitest'

import { IngestJobOrdersUseCase } from '@/modules/labor-export/application/use-cases/ingest-job-orders.use-case'

import type { JobOrderListing } from '@/modules/labor-export/application/ports/job-order-listing.port'
import type {
  ExtractedJobOrder,
  JobOrderExtractionTask,
} from '@/modules/labor-export/application/ports/labor-extraction.port'
import type { LaborJobOrderRepository } from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { PageExtractionPort } from '@/shared-kernel/application/ports/page-extraction.port'

const TOPDONHANG = 'https://topdonhang.com/don-hang-thuc-pham-osaka-4/'
const COLAB = 'https://colab.moha.gov.vn/tin-tuc/6788/Tiep-nhan-ho-so.aspx'

function extracted(overrides: Partial<ExtractedJobOrder> = {}): ExtractedJobOrder {
  return {
    isJobOrder: true,
    title: 'Chế biến thực phẩm tại Osaka',
    country: 'JP',
    industry: 'Thực phẩm',
    location: 'Osaka',
    openings: 6,
    salary: '180.000 yên/tháng',
    minAge: 18,
    maxAge: 30,
    gender: 'Nữ',
    contractDuration: '3 năm',
    employer: null,
    agencyName: 'TBR., JSC',
    deadline: null,
    interviewDate: '2026-12-20',
    summary: 'Đóng gói cơm hộp.',
    ...overrides,
  }
}

describe('ingestJobOrdersUseCase', () => {
  let listing: { list: ReturnType<typeof vi.fn> }
  let repository: { upsert: ReturnType<typeof vi.fn>; markSeen: ReturnType<typeof vi.fn> }
  let page: ExtractedJobOrder
  let unchanged: boolean
  let useCase: IngestJobOrdersUseCase

  beforeEach(() => {
    listing = { list: vi.fn() }
    repository = { upsert: vi.fn(), markSeen: vi.fn() }
    page = extracted()
    unchanged = false
    const pageExtraction: PageExtractionPort = {
      ingest: async (targetUrl, _task, persist) => {
        const result = {
          targetUrl,
          status: 'SUCCESS' as const,
          unchanged,
          providerUsed: null,
          recordsIngested: 0,
          errorDetails: null,
          runDurationMs: 1,
        }
        if (unchanged) return result
        try {
          return { ...result, recordsIngested: await persist(page as never) }
        } catch (error) {
          return { ...result, status: 'FAILED', errorDetails: (error as Error).message }
        }
      },
    }
    useCase = new IngestJobOrdersUseCase(
      listing as unknown as JobOrderListing,
      pageExtraction,
      {} as JobOrderExtractionTask,
      repository as unknown as LaborJobOrderRepository,
    )
  })

  it('does not take the listing site for the sending company', async () => {
    for (const agencyName of ['TopDonHang.com', 'Top đơn hàng']) {
      page = extracted({ agencyName })
      await useCase.execute(TOPDONHANG)
    }

    expect(repository.upsert).toHaveBeenCalledTimes(2)
    for (const [draft] of repository.upsert.mock.calls) expect(draft.agencyName).toBeNull()
  })

  it('does not report the interview date as an application deadline', async () => {
    page = extracted({ deadline: '2026-12-21', interviewDate: '2026-12-21' })

    await useCase.execute(TOPDONHANG)

    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ deadline: null, interviewDate: '2026-12-21' }),
    )
  })

  it('stores a third-party order with its source and the agency the page names', async () => {
    const result = await useCase.execute(TOPDONHANG)

    expect(result).toMatchObject({ status: 'SUCCESS', recordsIngested: 1 })
    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceUrl: TOPDONHANG,
        sourceName: 'topdonhang.com',
        sourceType: 'THIRD_PARTY',
        country: 'JP',
        agencyName: 'TBR., JSC',
        interviewDate: '2026-12-20',
      }),
    )
  })

  it('marks a COLAB notice as official and takes the country from the page', async () => {
    page = extracted({ country: 'TW', agencyName: null })

    await useCase.execute(COLAB)

    expect(repository.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceType: 'OFFICIAL',
        country: 'TW',
        agencyName: 'Trung tâm Lao động ngoài nước (COLAB)',
      }),
    )
  })

  it('stores nothing for a page that is not a job order', async () => {
    page = extracted({ isJobOrder: false })

    const result = await useCase.execute(COLAB)

    expect(result).toMatchObject({ status: 'SUCCESS', recordsIngested: 0 })
    expect(repository.upsert).not.toHaveBeenCalled()
  })

  it('fails an order without a title', async () => {
    page = extracted({ title: null })

    const result = await useCase.execute(TOPDONHANG)

    expect(result.status).toBe('FAILED')
    expect(repository.upsert).not.toHaveBeenCalled()
  })

  it('refreshes the seen time of an unchanged page', async () => {
    unchanged = true

    await useCase.execute(TOPDONHANG)

    expect(repository.upsert).not.toHaveBeenCalled()
    expect(repository.markSeen).toHaveBeenCalledWith(TOPDONHANG)
  })

  it('rejects a URL outside the catalogued sources', async () => {
    const result = await useCase.execute('https://example.com/don-hang-x/')

    expect(result).toMatchObject({ status: 'FAILED', recordsIngested: 0 })
  })

  it('lists every source and survives one that cannot be reached', async () => {
    listing.list
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce([TOPDONHANG])
      .mockResolvedValueOnce([])

    await expect(useCase.listUrls(2)).resolves.toEqual([TOPDONHANG])
    expect(listing.list).toHaveBeenCalledWith(expect.anything(), 2)
  })

  it('fails the listing when no source can be reached', async () => {
    listing.list.mockRejectedValue(new Error('timeout'))

    await expect(useCase.listUrls()).rejects.toThrow('timeout')
  })
})
