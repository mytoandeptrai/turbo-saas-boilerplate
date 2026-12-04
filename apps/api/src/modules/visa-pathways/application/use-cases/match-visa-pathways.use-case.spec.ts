import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MatchVisaPathwaysUseCase } from '@/modules/visa-pathways/application/use-cases/match-visa-pathways.use-case'
import { visaPathway } from '@/modules/visa-pathways/application/use-cases/visa-pathway.fixture'

import type { VisaPathwayRepository } from '@/modules/visa-pathways/application/ports/visa-pathway.repository.port'

describe('matchVisaPathwaysUseCase', () => {
  const repository = {
    findAll: vi.fn(),
    findById: vi.fn(),
    findBySlug: vi.fn(),
    upsert: vi.fn(),
  } satisfies VisaPathwayRepository
  const useCase = new MatchVisaPathwaysUseCase(repository)

  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('keeps failed pathways and orders by verdict, best first', async () => {
    repository.findAll.mockResolvedValue([
      visaPathway({
        visaSubclass: 'too young',
        ageRange: visaPathway().ageRange,
        status: 'OPEN',
        financialProofMinVnd: 900_000_000,
      }),
      visaPathway({ visaSubclass: 'closed', status: 'CLOSED' }),
      visaPathway({ visaSubclass: 'ballot' }),
      visaPathway({ visaSubclass: 'open', status: 'OPEN' }),
      visaPathway({
        visaSubclass: 'unclear',
        status: 'OPEN',
        englishRequirement: 'Functional English',
      }),
    ])

    const matches = await useCase.execute({ age: 24, ielts: 6, availableFundsVnd: 100_000_000 })

    expect(matches.map((match) => [match.pathway.visaSubclass, match.assessment.verdict])).toEqual([
      ['open', 'ELIGIBLE'],
      ['ballot', 'ELIGIBLE_BALLOT'],
      ['closed', 'ELIGIBLE_NOT_OPEN'],
      ['unclear', 'NEEDS_REVIEW'],
      ['too young', 'NOT_ELIGIBLE'],
    ])
  })

  it('limits the match to the target countries', async () => {
    repository.findAll.mockResolvedValue([])
    await useCase.execute({ age: 24, targetCountries: ['NZ'] })
    expect(repository.findAll).toHaveBeenCalledWith({ countries: ['NZ'] })
  })
})
