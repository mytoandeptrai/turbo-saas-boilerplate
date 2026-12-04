import type { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import type { VisaPathwayStatus } from '@/modules/visa-pathways/domain/enums/visa-pathway-status.enum'
import type { ExtractionTask } from '@/shared-kernel/application/ports/page-extraction.port'

/** One visa pathway as read from an official page; null means "not stated". */
export interface ExtractedVisaPathway {
  /** ISO 3166-1 alpha-2, upper case */
  country: string | null
  visaSubclass: string | null
  category: VisaCategory | null
  minAge: number | null
  maxAge: number | null
  educationMin: string | null
  englishRequirement: string | null
  financialProofAmount: number | null
  /** ISO 4217, upper case */
  financialProofCurrency: string | null
  financialProofAlternative: string | null
  quotaPerYear: number | null
  status: VisaPathwayStatus | null
  summaryMd: string | null
  processingSteps: string[]
}

export type VisaExtractionTask = ExtractionTask<ExtractedVisaPathway>

export const VISA_EXTRACTION_TASK = Symbol('VISA_EXTRACTION_TASK')
