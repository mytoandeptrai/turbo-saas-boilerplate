import { NetCost } from '@/modules/scholarship/domain/value-objects/net-cost.vo'

import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

type ProgramFinancials = Pick<
  UniversityProgram,
  | 'annualTuition'
  | 'tuitionCurrency'
  | 'estimatedAnnualLivingCost'
  | 'livingCostCurrency'
  | 'durationMonths'
>

type ScholarshipFunding = Pick<Scholarship, 'currency' | 'coverage'>

/**
 * Net cost of attending a program, in the program's tuition currency.
 *
 * Annual Net Cost = (Annual Tuition × (1 − TuitionCoveragePercent)) + Annual Living Cost − Annual Stipend
 *
 * Pass `null` as the scholarship to get the self-funded cost.
 */
export function calculateNetCost(
  program: ProgramFinancials,
  scholarship: ScholarshipFunding | null,
  rates: ExchangeRates,
): NetCost {
  const currency = program.tuitionCurrency
  const coveragePercent = scholarship ? tuitionCoveragePercent(scholarship) : 0
  const monthlyStipend = scholarship?.coverage.monthlyStipendAmount ?? 0

  return NetCost.create(
    currency,
    {
      annualTuition: program.annualTuition,
      annualTuitionWaiver: (program.annualTuition * coveragePercent) / 100,
      annualLivingCost: rates.convert(
        program.estimatedAnnualLivingCost,
        program.livingCostCurrency,
        currency,
      ),
      annualStipend: scholarship
        ? rates.convert(monthlyStipend * 12, scholarship.currency, currency)
        : 0,
    },
    program.durationMonths,
  )
}

function tuitionCoveragePercent(scholarship: ScholarshipFunding): number {
  if (!scholarship.coverage.coversTuition) return 0
  return Math.min(100, Math.max(0, scholarship.coverage.tuitionCoveragePercent))
}
