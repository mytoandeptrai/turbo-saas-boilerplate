import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export interface UniversityProgram {
  id: string
  slug: string
  universityName: string
  countryCode: string
  city: string
  programName: string
  degreeLevel: DegreeLevel
  durationMonths: number
  annualTuition: number
  tuitionCurrency: string
  estimatedAnnualLivingCost: number
  livingCostCurrency: string
  eligibility: EligibilityThresholds
}
