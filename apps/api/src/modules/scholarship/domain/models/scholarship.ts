import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import type { IntakeSemester } from '@/modules/scholarship/domain/enums/intake-semester.enum'
import type { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'
import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'
import type { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export interface ScholarshipCoverage {
  coversTuition: boolean
  /** Share of tuition waived, 0-100 */
  tuitionCoveragePercent: number
  /** Most tuition waived per year, in the scholarship currency; null when uncapped */
  annualTuitionWaiverCap: number | null
  coversAccommodation: boolean
  monthlyStipendAmount: number | null
  /** Stipend for the degree levels where it differs from `monthlyStipendAmount` */
  monthlyStipendByDegree: Partial<Record<DegreeLevel, number>>
  coversHealthInsurance: boolean
  coversAirfare: boolean
}

export interface Scholarship {
  id: string
  slug: string
  title: string
  provider: ScholarshipProvider
  countryCode: string
  description: string | null
  fundingType: FundingType
  currency: string
  degreeLevels: DegreeLevel[]
  /** Fields the scholarship is limited to; empty when it is open to every field */
  fieldsOfStudy: FieldOfStudy[]
  coverage: ScholarshipCoverage
  applicationStart: Date | null
  deadline: Date | null
  intakeYear: number | null
  intakeSemester: IntakeSemester | null
  requiresNomination: boolean
  eligibility: EligibilityThresholds
  /** How to apply, as extracted from the source page; null when it does not say */
  applicationGuide: ApplicationGuide | null
  sourceUrl: string
  sourceHash: string
  lastCrawledAt: Date
}

/** Everything about a scholarship that comes from its source page. */
export type ScholarshipDraft = Omit<Scholarship, 'id'>
