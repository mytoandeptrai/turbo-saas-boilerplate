import type { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import type { VisaPathwayStatus } from '@/modules/visa-pathways/domain/enums/visa-pathway-status.enum'
import type { VisaGuide } from '@/modules/visa-pathways/domain/models/visa-guide'
import type { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'

/** Proof of funds as the authority states it, before conversion to VND. */
export interface FinancialProof {
  amount: number
  /** ISO 4217 */
  currency: string
}

export interface VisaPathway {
  id: string
  /** Stable URL name derived from the country and the visa name */
  slug: string
  /** ISO 3166-1 alpha-2 */
  country: string
  visaSubclass: string
  category: VisaCategory
  ageRange: AgeRange
  educationMin: string | null
  englishRequirement: string | null
  financialProofMinVnd: number
  financialProof: FinancialProof | null
  /** What the authority accepts instead of own funds, e.g. a sponsor's declaration */
  financialProofAlternative: string | null
  quotaPerYear: number | null
  status: VisaPathwayStatus
  officialUrl: string
  summaryMd: string
  processingSteps: string[]
  /** Null until a reviewed walkthrough exists for the pathway */
  guide: VisaGuide | null
  updatedAt: Date
}

/**
 * A pathway as read from an official page. Null means the page did not
 * state the value, so an earlier known value must be kept.
 */
export interface VisaPathwayDraft {
  country: string
  visaSubclass: string
  category: VisaCategory
  minAge: number | null
  maxAge: number | null
  educationMin: string | null
  englishRequirement: string | null
  financialProofMinVnd: number | null
  financialProof: FinancialProof | null
  financialProofAlternative: string | null
  quotaPerYear: number | null
  status: VisaPathwayStatus | null
  officialUrl: string
  summaryMd: string | null
  processingSteps: string[]
}
