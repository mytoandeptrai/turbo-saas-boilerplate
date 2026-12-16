import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SearchLaborUseCase } from '@/modules/labor-export/application/use-cases/search-labor.use-case'

import type {
  LaborAgencyRepository,
  LaborJobOrderRepository,
  LaborProgramRepository,
} from '@/modules/labor-export/application/ports/labor-repositories.port'
import type { LaborAgency } from '@/modules/labor-export/domain/models/labor-agency'
import type { LaborJobOrder } from '@/modules/labor-export/domain/models/labor-job-order'

const now = new Date('2026-12-16T03:00:00Z')

const jobOrder = (overrides: Partial<LaborJobOrder>): LaborJobOrder =>
  ({
    id: 'id',
    sourceType: 'THIRD_PARTY',
    country: 'JP',
    agencyName: null,
    deadline: null,
    interviewDate: null,
    lastCrawledAt: now,
    ...overrides,
  }) as LaborJobOrder

describe('searchLaborUseCase', () => {
  let programs: { findBySlug: ReturnType<typeof vi.fn> }
  let jobOrders: { findAll: ReturnType<typeof vi.fn>; findById: ReturnType<typeof vi.fn> }
  let agencies: { findByCountry: ReturnType<typeof vi.fn> }
  let useCase: SearchLaborUseCase

  beforeEach(() => {
    programs = { findBySlug: vi.fn() }
    jobOrders = { findAll: vi.fn(), findById: vi.fn() }
    agencies = {
      findByCountry: vi.fn((country: string) =>
        Promise.resolve(
          country === 'JP'
            ? [
                {
                  name: 'GMS HA NOI JOINT STOCK COMPANY (GMS HANOI)',
                  status: 'LISTED',
                } as LaborAgency,
              ]
            : [],
        ),
      ),
    }
    useCase = new SearchLaborUseCase(
      programs as unknown as LaborProgramRepository,
      jobOrders as unknown as LaborJobOrderRepository,
      agencies as unknown as LaborAgencyRepository,
    )
  })

  it('hides expired orders and pages the rest', async () => {
    jobOrders.findAll.mockResolvedValue([
      jobOrder({ id: 'open-1', deadline: '2026-12-20' }),
      jobOrder({ id: 'closed', deadline: '2026-12-01' }),
      jobOrder({ id: 'open-2' }),
    ])

    const result = await useCase.findJobOrders({ page: 2, pageSize: 1 }, now)

    expect(result.total).toBe(2)
    expect(result.data.map(({ order }) => order.id)).toEqual(['open-2'])
  })

  it('returns expired orders on request, flagged', async () => {
    jobOrders.findAll.mockResolvedValue([jobOrder({ id: 'closed', deadline: '2026-12-01' })])

    const result = await useCase.findJobOrders({ page: 1, pageSize: 20, includeExpired: true }, now)

    expect(result.data).toMatchObject([{ expired: true }])
  })

  it('checks the sending organisation against the registry of the country', async () => {
    jobOrders.findAll.mockResolvedValue([
      jobOrder({ id: 'listed', agencyName: 'Công ty CP GMS Hà Nội' }),
      jobOrder({ id: 'unknown', agencyName: 'Công ty ABC' }),
      jobOrder({ id: 'no-registry', country: 'TW', agencyName: 'Công ty ABC' }),
      jobOrder({ id: 'state', country: 'TW', sourceType: 'OFFICIAL', agencyName: 'COLAB' }),
    ])

    const { data } = await useCase.findJobOrders({ page: 1, pageSize: 20 }, now)

    expect(data.map(({ agency }) => agency.check)).toEqual([
      'LISTED',
      'NOT_FOUND',
      'UNAVAILABLE',
      'STATE_BODY',
    ])
  })

  it('throws when a job order or programme does not exist', async () => {
    jobOrders.findById.mockResolvedValue(null)
    programs.findBySlug.mockResolvedValue(null)

    await expect(useCase.findJobOrder('missing')).rejects.toBeInstanceOf(NotFoundException)
    await expect(useCase.findProgram('missing')).rejects.toBeInstanceOf(NotFoundException)
  })
})
