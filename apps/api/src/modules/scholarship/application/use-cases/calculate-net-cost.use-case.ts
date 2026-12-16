import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import { EXCHANGE_RATE_PROVIDER } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import { calculateNetCost } from '@/modules/scholarship/domain/services/net-cost-calculator'
import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import type { ScholarshipRepository } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { UniversityProgramRepository } from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type { NetCostBreakdown } from '@/modules/scholarship/domain/value-objects/net-cost.vo'

export interface CalculateNetCostInput {
  programId: string
  /** Omit for the self-funded cost */
  scholarshipId?: string
  /** Extra currency to express the result in; defaults to VND */
  currency?: string
}

export interface NetCostResult {
  program: UniversityProgram
  scholarship: Scholarship | null
  /** In the program's tuition currency */
  local: NetCostBreakdown
  vnd: NetCostBreakdown
  /** In the requested currency */
  selected: NetCostBreakdown
  supportedCurrencies: string[]
}

@Injectable()
export class CalculateNetCostUseCase {
  constructor(
    @Inject(UNIVERSITY_PROGRAM_REPOSITORY)
    private readonly programRepository: UniversityProgramRepository,
    @Inject(SCHOLARSHIP_REPOSITORY)
    private readonly scholarshipRepository: ScholarshipRepository,
    @Inject(EXCHANGE_RATE_PROVIDER)
    private readonly exchangeRateProvider: ExchangeRateProvider,
  ) {}

  async execute(input: CalculateNetCostInput): Promise<NetCostResult> {
    const rates = await this.exchangeRateProvider.getRates()
    const currency = input.currency ?? ExchangeRates.BASE_CURRENCY
    if (!rates.supports(currency)) {
      throw new BadRequestException({
        code: ErrorCode.UNSUPPORTED_CURRENCY,
        message: `Currency ${currency} is not supported; use one of ${rates.currencies.join(', ')}`,
      })
    }

    const program = await this.programRepository.findById(input.programId)
    if (!program) {
      throw new NotFoundException({
        code: ErrorCode.PROGRAM_NOT_FOUND,
        message: `Program ${input.programId} not found`,
      })
    }

    const scholarship = input.scholarshipId
      ? await this.#loadApplicableScholarship(input.scholarshipId, program.id)
      : null

    const unsupported = [
      program.tuitionCurrency,
      program.livingCostCurrency,
      ...(scholarship ? [scholarship.currency] : []),
    ].find((code) => !rates.supports(code))
    if (unsupported) {
      throw new UnprocessableEntityException({
        code: ErrorCode.UNSUPPORTED_CURRENCY,
        message: `No exchange rate is configured for ${unsupported}`,
      })
    }

    const local = calculateNetCost(program, scholarship, rates)
    return {
      program,
      scholarship,
      local: local.toBreakdown(),
      vnd: local.convertTo(ExchangeRates.BASE_CURRENCY, rates).toBreakdown(),
      selected: local.convertTo(currency, rates).toBreakdown(),
      supportedCurrencies: rates.currencies,
    }
  }

  async #loadApplicableScholarship(scholarshipId: string, programId: string): Promise<Scholarship> {
    const scholarship = await this.scholarshipRepository.findById(scholarshipId)
    if (!scholarship) {
      throw new NotFoundException({
        code: ErrorCode.SCHOLARSHIP_NOT_FOUND,
        message: `Scholarship ${scholarshipId} not found`,
      })
    }
    const applicable = await this.scholarshipRepository.isMappedToProgram(scholarshipId, programId)
    if (!applicable) {
      throw new UnprocessableEntityException({
        code: ErrorCode.SCHOLARSHIP_NOT_APPLICABLE,
        message: `Scholarship ${scholarshipId} does not apply to program ${programId}`,
      })
    }
    return scholarship
  }
}
