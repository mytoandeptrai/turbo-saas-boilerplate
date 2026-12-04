import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { beforeEach, describe, expect, it } from 'vitest'

import { ScholarshipFixtures } from '@/__tests__/unit/factories/domain-fixtures'
import { createScholarshipMocks } from '@/__tests__/unit/factories/mock-factory'
import { CalculateNetCostUseCase } from '@/modules/scholarship/application/use-cases/calculate-net-cost.use-case'
import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

describe('calculateNetCostUseCase', () => {
  let useCase: CalculateNetCostUseCase
  let mocks: ReturnType<typeof createScholarshipMocks>

  // Fixture program: tuition 100,000 TWD + living 180,000 TWD per year, 24 months
  const program = ScholarshipFixtures.program()
  // Fixture scholarship: 100% tuition + 20,000 TWD per month
  const scholarship = ScholarshipFixtures.scholarship()

  beforeEach(() => {
    mocks = createScholarshipMocks()
    useCase = new CalculateNetCostUseCase(
      mocks.programRepository,
      mocks.scholarshipRepository,
      mocks.exchangeRateProvider,
    )
    mocks.exchangeRateProvider.getRates.mockResolvedValue(
      ExchangeRates.create({ USD: 25_000, TWD: 800 }),
    )
    mocks.programRepository.findById.mockResolvedValue(program)
    mocks.scholarshipRepository.findById.mockResolvedValue(scholarship)
    mocks.scholarshipRepository.isMappedToProgram.mockResolvedValue(true)
  })

  it('returns the self-funded cost in local currency and VND by default', async () => {
    const result = await useCase.execute({ programId: program.id })

    expect(result.scholarship).toBeNull()
    expect(result.local.currency).toBe('TWD')
    expect(result.local.annualNetCost).toBe(280_000)
    expect(result.vnd.currency).toBe('VND')
    expect(result.vnd.annualNetCost).toBe(224_000_000)
    expect(result.selected).toEqual(result.vnd)
    expect(mocks.scholarshipRepository.findById).not.toHaveBeenCalled()
  })

  it('subtracts the scholarship and reports the surplus', async () => {
    const result = await useCase.execute({ programId: program.id, scholarshipId: scholarship.id })

    // 100,000 × (1 − 1) + 180,000 − 240,000
    expect(result.local.annualNetCost).toBe(-60_000)
    expect(result.local.annualOutOfPocket).toBe(0)
    expect(result.local.annualSurplus).toBe(60_000)
    expect(result.vnd.annualTotalAid).toBe(272_000_000)
    expect(result.local.totalNetCost).toBe(-120_000)
  })

  it('expresses the result in the requested currency', async () => {
    const result = await useCase.execute({ programId: program.id, currency: 'USD' })

    expect(result.selected.currency).toBe('USD')
    expect(result.selected.annualNetCost).toBeCloseTo(8960, 6)
    expect(result.supportedCurrencies).toEqual(['TWD', 'USD', 'VND'])
  })

  it('rejects an unsupported target currency', async () => {
    await expect(useCase.execute({ programId: program.id, currency: 'JPY' })).rejects.toThrow(
      BadRequestException,
    )
  })

  it('throws NotFoundException for an unknown program', async () => {
    mocks.programRepository.findById.mockResolvedValue(null)

    await expect(useCase.execute({ programId: 'missing' })).rejects.toThrow(NotFoundException)
  })

  it('throws NotFoundException for an unknown scholarship', async () => {
    mocks.scholarshipRepository.findById.mockResolvedValue(null)

    await expect(
      useCase.execute({ programId: program.id, scholarshipId: 'missing' }),
    ).rejects.toThrow(NotFoundException)
  })

  it('rejects a scholarship that does not apply to the program', async () => {
    mocks.scholarshipRepository.isMappedToProgram.mockResolvedValue(false)

    await expect(
      useCase.execute({ programId: program.id, scholarshipId: scholarship.id }),
    ).rejects.toThrow(UnprocessableEntityException)
  })

  it('rejects a program priced in a currency without an exchange rate', async () => {
    mocks.programRepository.findById.mockResolvedValue(
      ScholarshipFixtures.program({ tuitionCurrency: 'HUF' }),
    )

    await expect(useCase.execute({ programId: program.id })).rejects.toThrow(
      UnprocessableEntityException,
    )
  })
})
