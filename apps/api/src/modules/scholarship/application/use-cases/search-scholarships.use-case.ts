import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import { fundingTiersAtLeast } from '@/modules/scholarship/domain/enums/funding-type.enum'
import { curatedScholarshipGuide } from '@/modules/scholarship/domain/guides/curated-scholarship-guides'
import { generalScholarshipGuide } from '@/modules/scholarship/domain/guides/general-scholarship-guide'
import { applicationStatusAt } from '@/modules/scholarship/domain/services/application-window'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type {
  ScholarshipRepository,
  ScholarshipSortField,
} from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { UniversityProgramRepository } from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { ApplicationStatus } from '@/modules/scholarship/domain/enums/application-status.enum'
import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import type { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'
import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'
import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type {
  EligibilityThresholds,
  MatchReason,
  StudentProfile,
} from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export interface SearchScholarshipsInput extends StudentProfile {
  q?: string
  countryCodes?: string[]
  degreeLevels?: DegreeLevel[]
  fieldsOfStudy?: FieldOfStudy[]
  fundingTypes?: FundingType[]
  /** Keep scholarships at least this generous */
  minFundingTier?: FundingType
  /** Drop scholarships whose requirements the profile does not meet */
  eligibleOnly?: boolean
  sortBy?: ScholarshipSortField
  sortOrder?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface ScholarshipSearchItem {
  scholarship: Scholarship
  applicationStatus: ApplicationStatus
  /** Null when no student profile was supplied */
  matchCategory: MatchCategory | null
  /** Which criteria decided the category; empty without a profile */
  matchReasons: MatchReason[]
}

export interface ScholarshipDetail extends ScholarshipSearchItem {
  /** Hand-written guide when one exists, otherwise what the crawler extracted */
  guide: ApplicationGuide | null
  programs: UniversityProgram[]
}

@Injectable()
export class SearchScholarshipsUseCase {
  constructor(
    @Inject(SCHOLARSHIP_REPOSITORY)
    private readonly scholarshipRepository: ScholarshipRepository,
    @Inject(UNIVERSITY_PROGRAM_REPOSITORY)
    private readonly programRepository: UniversityProgramRepository,
  ) {}

  async execute(
    input: SearchScholarshipsInput,
    now = new Date(),
  ): Promise<{ data: ScholarshipSearchItem[]; total: number }> {
    const profile = toProfile(input)
    const result = await this.scholarshipRepository.search({
      q: input.q,
      countryCodes: input.countryCodes,
      degreeLevels: input.degreeLevels,
      fieldsOfStudy: input.fieldsOfStudy,
      fundingTypes: resolveFundingTypes(input.fundingTypes, input.minFundingTier),
      ...(input.eligibleOnly && eligibilityFilters(profile)),
      sortBy: input.sortBy ?? 'deadline',
      sortOrder: input.sortOrder ?? 'asc',
      page: input.page ?? 1,
      pageSize: input.pageSize ?? 20,
    })

    return {
      data: result.data.map((scholarship) => toItem(scholarship, profile, now)),
      total: result.total,
    }
  }

  async findBySlug(
    slug: string,
    profile: StudentProfile = {},
    now = new Date(),
  ): Promise<ScholarshipDetail> {
    const scholarship = await this.scholarshipRepository.findBySlug(slug)
    if (!scholarship) {
      throw new NotFoundException({
        code: ErrorCode.SCHOLARSHIP_NOT_FOUND,
        message: `Scholarship "${slug}" not found`,
      })
    }
    const programs = await this.programRepository.findByScholarshipId(scholarship.id)
    return {
      ...toItem(scholarship, toProfile(profile), now),
      programs,
      guide:
        curatedScholarshipGuide(scholarship.countryCode, scholarship.title) ??
        scholarship.applicationGuide ??
        generalScholarshipGuide(scholarship.provider, scholarship.sourceUrl),
    }
  }
}

/** A GPA only counts as part of the profile when its scale is known. */
export function toProfile(input: StudentProfile): StudentProfile {
  const hasGpa = input.gpa !== undefined && input.gpaScale !== undefined
  return {
    ...(hasGpa && { gpa: input.gpa, gpaScale: input.gpaScale }),
    ...(input.ielts !== undefined && { ielts: input.ielts }),
    ...(input.toefl !== undefined && { toefl: input.toefl }),
    ...(input.workExpYears !== undefined && { workExpYears: input.workExpYears }),
    ...(input.age !== undefined && { age: input.age }),
  }
}

export function eligibilityFilters(profile: StudentProfile) {
  return {
    ...(profile.gpa !== undefined &&
      profile.gpaScale !== undefined && {
        maxRequiredGpa: { gpa: profile.gpa, scale: profile.gpaScale },
      }),
    ...(profile.ielts !== undefined && { maxRequiredIelts: profile.ielts }),
    ...(profile.toefl !== undefined && { maxRequiredToefl: profile.toefl }),
    ...(profile.workExpYears !== undefined && { maxRequiredWorkExpYears: profile.workExpYears }),
    ...(profile.age !== undefined && { minAllowedAge: profile.age }),
  }
}

export function toMatch(
  eligibility: EligibilityThresholds,
  profile: StudentProfile,
): { matchCategory: MatchCategory | null; matchReasons: MatchReason[] } {
  const { category, reasons } = eligibility.assess(profile)
  return { matchCategory: category, matchReasons: reasons }
}

function resolveFundingTypes(
  fundingTypes: FundingType[] | undefined,
  minFundingTier: FundingType | undefined,
): FundingType[] | undefined {
  if (!minFundingTier) return fundingTypes
  const tiers = fundingTiersAtLeast(minFundingTier)
  return fundingTypes ? fundingTypes.filter((type) => tiers.includes(type)) : tiers
}

function toItem(
  scholarship: Scholarship,
  profile: StudentProfile,
  now: Date,
): ScholarshipSearchItem {
  return {
    scholarship,
    applicationStatus: applicationStatusAt(scholarship, now),
    ...toMatch(scholarship.eligibility, profile),
  }
}
