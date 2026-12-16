import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import type { IntakeSemester } from '@/modules/scholarship/domain/enums/intake-semester.enum'
import type { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'

export const LlmProviderName = {
  GEMINI: 'GEMINI',
  DEEPSEEK: 'DEEPSEEK',
  COARENA: 'COARENA',
  CROWLLM: 'CROWLLM',
  NUMES: 'NUMES',
} as const

export type LlmProviderName = (typeof LlmProviderName)[keyof typeof LlmProviderName]

/** One scholarship as read from a source page, validated but not yet persisted. */
export interface ExtractedApplicationGuide {
  timeline: string | null
  applyUrl: string | null
  steps: { title: string; detail: string }[]
  documents: { name: string; note: string | null }[]
}

export interface ExtractedScholarship {
  title: string
  provider: ScholarshipProvider
  /** ISO 3166-1 alpha-2, upper case */
  countryCode: string
  description: string | null
  fundingType: FundingType
  /** ISO 4217, upper case */
  currency: string
  degreeLevels: DegreeLevel[]
  /** Empty when the scholarship is open to every field */
  fieldsOfStudy: FieldOfStudy[]
  /** Null when the page does not explain how to apply */
  applicationGuide: ExtractedApplicationGuide | null
  coversTuition: boolean
  /** 0-100 */
  tuitionCoveragePercent: number
  /** Per year, in `currency` */
  annualTuitionWaiverCap: number | null
  coversAccommodation: boolean
  monthlyStipendAmount: number | null
  monthlyStipendByDegree: Partial<Record<DegreeLevel, number>>
  coversHealthInsurance: boolean
  coversAirfare: boolean
  /** ISO date (YYYY-MM-DD) */
  applicationStart: string | null
  /** ISO date (YYYY-MM-DD) */
  deadline: string | null
  intakeYear: number | null
  intakeSemester: IntakeSemester | null
  requiresNomination: boolean
  minGpa: number | null
  gpaScale: 4 | 10 | null
  minIelts: number | null
  minToefl: number | null
  minWorkExpYears: number | null
  valuesWorkExperience: boolean
  maxAge: number | null
}

export interface LlmExtractionResult {
  provider: LlmProviderName
  scholarships: ExtractedScholarship[]
}

/** Raised when a provider answered but its output did not match the schema. */
export class LlmValidationError extends Error {
  override readonly name = 'LlmValidationError'
}

/**
 * Turns the text of a scholarship page into structured records.
 *
 * Throws LlmValidationError when the model output cannot be validated,
 * and a plain Error for transport failures (rate limit, timeout, ...).
 */
export interface ILlmExtractor {
  extract(content: string, sourceUrl: string): Promise<LlmExtractionResult>
}

export const LLM_EXTRACTOR = Symbol('LLM_EXTRACTOR')
