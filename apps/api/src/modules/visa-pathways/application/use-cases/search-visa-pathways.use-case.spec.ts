import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SearchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/search-visa-pathways.use-case'
import { visaPathway } from '@/modules/visa-pathways/application/use-cases/visa-pathway.fixture'
import { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'

import type { VisaPathwayRepository } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'

const workHoliday = visaPathway()
const opportunityCard = visaPathway({
  id: '00000000-0000-4000-8000-000000000002',
  country: 'DE',
  visaSubclass: 'Chancenkarte - Opportunity Card',
  category: 'JOB_SEEKER',
  ageRange: AgeRange.create(null, null),
  englishRequirement: null,
  financialProofMinVnd: 360_000_000,
  quotaPerYear: null,
  status: 'OPEN',
})

describe('searchVisaPathwaysUseCase', () => {
  const repository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findBySlug: vi.fn(),
    upsert: vi.fn(),
  } satisfies VisaPathwayRepository
  const useCase = new SearchVisaPathwaysUseCase(repository)

  beforeEach(() => {
    vi.resetAllMocks()
    repository.findAll.mockResolvedValue([workHoliday, opportunityCard])
  })

  it('passes country and category filters to the repository', async () => {
    await useCase.execute({ countries: ['AU'], categories: ['WORKING_HOLIDAY'] })
    expect(repository.findAll).toHaveBeenCalledWith({
      countries: ['AU'],
      categories: ['WORKING_HOLIDAY'],
    })
  })

  it('returns every pathway unassessed without applicant details', async () => {
    const result = await useCase.execute({})
    expect(result.total).toBe(2)
    expect(result.data.every((item) => item.assessment === null)).toBe(true)
  })

  it('drops pathways the applicant cannot qualify for', async () => {
    const result = await useCase.execute({ age: 35 })
    expect(result.total).toBe(1)
    expect(result.data[0]?.pathway.country).toBe('DE')
    expect(result.data[0]?.assessment?.verdict).toBe('NEEDS_REVIEW')
  })

  it('drops pathways whose proof of funds exceeds the budget', async () => {
    const result = await useCase.execute({ age: 24, ielts: 6, availableFundsVnd: 100_000_000 })
    expect(result.data.map((item) => item.pathway.country)).toEqual(['AU'])
    expect(result.data[0]?.assessment?.verdict).toBe('ELIGIBLE_BALLOT')
  })

  it('paginates after filtering', async () => {
    const result = await useCase.execute({ page: 2, pageSize: 1 })
    expect(result.total).toBe(2)
    expect(result.data.map((item) => item.pathway.country)).toEqual(['DE'])
  })

  it('finds one pathway and assesses it when details are given', async () => {
    repository.findById.mockResolvedValue(workHoliday)
    expect((await useCase.findById(workHoliday.id)).assessment).toBeNull()
    const assessed = await useCase.findById(workHoliday.id, { age: 40 })
    expect(assessed.assessment?.verdict).toBe('NOT_ELIGIBLE')
  })

  it('throws when the pathway does not exist', async () => {
    repository.findById.mockResolvedValue(null)
    await expect(useCase.findById('missing')).rejects.toBeInstanceOf(NotFoundException)
  })
})
