import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import type { Scholarship, ScholarshipDraft } from '@/modules/scholarship/domain/models/scholarship'
import type { GpaScale } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export type ScholarshipSortField = 'deadline' | 'title' | 'monthlyStipendAmount' | 'lastCrawledAt'

export interface ScholarshipSearchCriteria {
  q?: string
  countryCodes?: string[]
  degreeLevels?: DegreeLevel[]
  fieldsOfStudy?: FieldOfStudy[]
  fundingTypes?: FundingType[]
  /** Keep only scholarships whose GPA requirement is at most this GPA */
  maxRequiredGpa?: { gpa: number; scale: GpaScale }
  /** Keep only scholarships whose IELTS requirement is at most this band */
  maxRequiredIelts?: number
  maxRequiredToefl?: number
  maxRequiredWorkExpYears?: number
  /** Keep only scholarships that accept applicants of this age */
  minAllowedAge?: number
  sortBy: ScholarshipSortField
  sortOrder: 'asc' | 'desc'
  page: number
  pageSize: number
}

export interface ScholarshipRepository {
  search(criteria: ScholarshipSearchCriteria): Promise<{ data: Scholarship[]; total: number }>
  findBySlug(slug: string): Promise<Scholarship | null>
  findById(id: string): Promise<Scholarship | null>
  findByProgramId(programId: string): Promise<Scholarship[]>
  /** True when the scholarship is mapped to the program. */
  isMappedToProgram(scholarshipId: string, programId: string): Promise<boolean>
  /**
   * Make the scholarships of one source page match `drafts`: upsert each
   * draft by slug, delete scholarships of that page that are no longer
   * listed, and replace each scholarship's program mappings.
   */
  replaceForSource(
    sourceUrl: string,
    drafts: { draft: ScholarshipDraft; programIds: string[] }[],
  ): Promise<number>
  /** Record that an unchanged source page was seen again. */
  touchSource(sourceUrl: string, crawledAt: Date): Promise<void>
}

export const SCHOLARSHIP_REPOSITORY = Symbol('SCHOLARSHIP_REPOSITORY')
