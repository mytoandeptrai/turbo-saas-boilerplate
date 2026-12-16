import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export interface UniversityProgram {
  id: string
  slug: string
  universityName: string
  countryCode: string
  city: string
  programName: string
  degreeLevel: DegreeLevel
  fieldOfStudy: FieldOfStudy | null
  durationMonths: number
  annualTuition: number
  tuitionCurrency: string
  estimatedAnnualLivingCost: number
  livingCostCurrency: string
  eligibility: EligibilityThresholds
}
