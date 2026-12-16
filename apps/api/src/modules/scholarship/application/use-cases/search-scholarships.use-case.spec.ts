import { NotFoundException } from '@nestjs/common'
import { beforeEach, describe, expect, it } from 'vitest'

import { ScholarshipFixtures } from '@/__tests__/unit/factories/domain-fixtures'
import { createScholarshipMocks } from '@/__tests__/unit/factories/mock-factory'
import { SearchScholarshipsUseCase } from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'

const NOW = new Date('2027-03-15T00:00:00.000Z')

describe('searchScholarshipsUseCase', () => {
  let useCase: SearchScholarshipsUseCase
  let mocks: ReturnType<typeof createScholarshipMocks>

  beforeEach(() => {
    mocks = createScholarshipMocks()
    useCase = new SearchScholarshipsUseCase(mocks.scholarshipRepository, mocks.programRepository)
    mocks.scholarshipRepository.search.mockResolvedValue({
      data: [ScholarshipFixtures.scholarship()],
      total: 1,
    })
  })

  describe('execute', () => {
    it('applies default sorting and pagination', async () => {
      await useCase.execute({}, NOW)

      expect(mocks.scholarshipRepository.search).toHaveBeenCalledWith({
        q: undefined,
        countryCodes: undefined,
        degreeLevels: undefined,
        fundingTypes: undefined,
        sortBy: 'deadline',
        sortOrder: 'asc',
        page: 1,
        pageSize: 20,
      })
    })

    it('expands a minimum funding tier into all tiers at least as generous', async () => {
      await useCase.execute({ minFundingTier: 'FULL_TUITION' }, NOW)

      const criteria = mocks.scholarshipRepository.search.mock.calls[0]![0]
      expect(criteria.fundingTypes?.toSorted()).toEqual(['FULL_RIDE', 'FULL_TUITION'])
    })

    it('intersects explicit funding types with the minimum tier', async () => {
      await useCase.execute(
        { fundingTypes: ['FULL_RIDE', 'STIPEND_ONLY'], minFundingTier: 'PARTIAL_TUITION' },
        NOW,
      )

      const criteria = mocks.scholarshipRepository.search.mock.calls[0]![0]
      expect(criteria.fundingTypes).toEqual(['FULL_RIDE'])
    })

    it('does not filter by the profile unless eligibleOnly is set', async () => {
      await useCase.execute({ gpa: 8, gpaScale: 10, ielts: 7 }, NOW)

      const criteria = mocks.scholarshipRepository.search.mock.calls[0]![0]
      expect(criteria.maxRequiredGpa).toBeUndefined()
      expect(criteria.maxRequiredIelts).toBeUndefined()
    })

    it('pushes the profile down as filters when eligibleOnly is set', async () => {
      await useCase.execute({ gpa: 8, gpaScale: 10, ielts: 7, eligibleOnly: true }, NOW)

      const criteria = mocks.scholarshipRepository.search.mock.calls[0]![0]
      expect(criteria.maxRequiredGpa).toEqual({ gpa: 8, scale: 10 })
      expect(criteria.maxRequiredIelts).toBe(7)
    })

    it('ignores a GPA given without its scale', async () => {
      const result = await useCase.execute({ gpa: 2, eligibleOnly: true }, NOW)

      const criteria = mocks.scholarshipRepository.search.mock.calls[0]![0]
      expect(criteria.maxRequiredGpa).toBeUndefined()
      expect(result.data[0]!.matchCategory).toBeNull()
    })

    it('leaves matchCategory null without a student profile', async () => {
      const result = await useCase.execute({}, NOW)

      expect(result.data[0]!.matchCategory).toBeNull()
    })

    it('categorizes each scholarship against the student profile', async () => {
      mocks.scholarshipRepository.search.mockResolvedValue({
        data: [ScholarshipFixtures.scholarship()],
        total: 1,
      })

      // Fixture requires GPA 3.0/4 and IELTS 6.0
      const safety = await useCase.execute({ gpa: 8, gpaScale: 10, ielts: 6.5 }, NOW)
      const target = await useCase.execute({ gpa: 8, gpaScale: 10, ielts: 5.5 }, NOW)
      const reach = await useCase.execute({ gpa: 6, gpaScale: 10, ielts: 6.5 }, NOW)

      expect(safety.data[0]!.matchCategory).toBe('SAFETY')
      expect(target.data[0]!.matchCategory).toBe('TARGET')
      expect(reach.data[0]!.matchCategory).toBe('REACH')
    })

    it('derives the application status from the deadline', async () => {
      // Fixture deadline is 2027-03-31
      const approaching = await useCase.execute({}, NOW)
      const closed = await useCase.execute({}, new Date('2027-04-02T00:00:00.000Z'))

      expect(approaching.data[0]!.applicationStatus).toBe('APPROACHING_DEADLINE')
      expect(closed.data[0]!.applicationStatus).toBe('CLOSED')
    })
  })

  describe('findBySlug', () => {
    it('returns the scholarship with its eligible programs', async () => {
      const scholarship = ScholarshipFixtures.scholarship()
      const program = ScholarshipFixtures.program()
      mocks.scholarshipRepository.findBySlug.mockResolvedValue(scholarship)
      mocks.programRepository.findByScholarshipId.mockResolvedValue([program])

      const detail = await useCase.findBySlug(scholarship.slug, {}, NOW)

      expect(detail.scholarship).toBe(scholarship)
      expect(detail.programs).toEqual([program])
      expect(mocks.programRepository.findByScholarshipId).toHaveBeenCalledWith(scholarship.id)
    })

    it('throws NotFoundException for an unknown slug', async () => {
      mocks.scholarshipRepository.findBySlug.mockResolvedValue(null)

      await expect(useCase.findBySlug('missing')).rejects.toThrow(NotFoundException)
    })
  })
})
