import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type { GpaScale } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export type ProgramSortField = 'universityName' | 'programName' | 'annualTuition'

export interface ProgramSearchCriteria {
  q?: string
  countryCodes?: string[]
  degreeLevels?: DegreeLevel[]
  fieldsOfStudy?: FieldOfStudy[]
  maxRequiredGpa?: { gpa: number; scale: GpaScale }
  maxRequiredIelts?: number
  maxRequiredToefl?: number
  maxRequiredWorkExpYears?: number
  sortBy: ProgramSortField
  sortOrder: 'asc' | 'desc'
  page: number
  pageSize: number
}

export interface UniversityProgramRepository {
  search(criteria: ProgramSearchCriteria): Promise<{ data: UniversityProgram[]; total: number }>
  findById(id: string): Promise<UniversityProgram | null>
  findByScholarshipId(scholarshipId: string): Promise<UniversityProgram[]>
  /** An empty `degreeLevels` or `fieldsOfStudy` places no restriction. */
  findIdsByCountryAndDegrees(
    countryCode: string,
    degreeLevels: DegreeLevel[],
    fieldsOfStudy: FieldOfStudy[],
  ): Promise<string[]>
}

export const UNIVERSITY_PROGRAM_REPOSITORY = Symbol('UNIVERSITY_PROGRAM_REPOSITORY')
