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
  | 'degreeLevel'
>

type ScholarshipFunding = Pick<Scholarship, 'currency' | 'coverage'>

/**
 * Net cost of attending a program, in the program's tuition currency.
 *
 * Annual Net Cost = (Annual Tuition × (1 − TuitionCoveragePercent)) + Annual Living Cost − Annual Stipend
 *
 * The waiver never exceeds the scholarship's annual cap, and the stipend is the
 * one paid at the program's degree level when the scholarship states one.
 *
 * Pass `null` as the scholarship to get the self-funded cost.
 */
export function calculateNetCost(
  program: ProgramFinancials,
  scholarship: ScholarshipFunding | null,
  rates: ExchangeRates,
): NetCost {
  const currency = program.tuitionCurrency
  const monthlyStipend =
    scholarship?.coverage.monthlyStipendByDegree[program.degreeLevel] ??
    scholarship?.coverage.monthlyStipendAmount ??
    0

  return NetCost.create(
    currency,
    {
      annualTuition: program.annualTuition,
      annualTuitionWaiver: scholarship ? annualTuitionWaiver(program, scholarship, rates) : 0,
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

function annualTuitionWaiver(
  program: ProgramFinancials,
  scholarship: ScholarshipFunding,
  rates: ExchangeRates,
): number {
  const { coversTuition, tuitionCoveragePercent, annualTuitionWaiverCap } = scholarship.coverage
  if (!coversTuition) return 0
  const percent = Math.min(100, Math.max(0, tuitionCoveragePercent))
  const waiver = (program.annualTuition * percent) / 100
  if (annualTuitionWaiverCap === null) return waiver
  const cap = rates.convert(annualTuitionWaiverCap, scholarship.currency, program.tuitionCurrency)
  return Math.min(waiver, cap)
}
