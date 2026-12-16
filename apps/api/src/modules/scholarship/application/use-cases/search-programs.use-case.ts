import { Inject, Injectable, NotFoundException } from '@nestjs/common'

import { SCHOLARSHIP_REPOSITORY } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import { UNIVERSITY_PROGRAM_REPOSITORY } from '@/modules/scholarship/application/ports/university-program.repository.port'
import {
  eligibilityFilters,
  toMatch,
  toProfile,
} from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'
import { programApplicationGuide } from '@/modules/scholarship/domain/guides/program-guides'
import { ErrorCode } from '@/shared-kernel/infrastructure/enums/error-code'

import type { ScholarshipRepository } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type {
  ProgramSortField,
  UniversityProgramRepository,
} from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import type { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import type { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'
import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'
import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type {
  MatchReason,
  StudentProfile,
} from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

export interface SearchProgramsInput extends StudentProfile {
  q?: string
  countryCodes?: string[]
  degreeLevels?: DegreeLevel[]
  fieldsOfStudy?: FieldOfStudy[]
  eligibleOnly?: boolean
  sortBy?: ProgramSortField
  sortOrder?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}

export interface ProgramSearchItem {
  program: UniversityProgram
  /** Null when no student profile was supplied */
  matchCategory: MatchCategory | null
  /** Which criteria decided the category; empty without a profile */
  matchReasons: MatchReason[]
}

export interface ProgramDetail extends ProgramSearchItem {
  scholarships: Scholarship[]
  /** The usual admission route for the program's country and degree */
  guide: ApplicationGuide | null
}

@Injectable()
export class SearchProgramsUseCase {
  constructor(
    @Inject(UNIVERSITY_PROGRAM_REPOSITORY)
    private readonly programRepository: UniversityProgramRepository,
    @Inject(SCHOLARSHIP_REPOSITORY)
    private readonly scholarshipRepository: ScholarshipRepository,
  ) {}

  async execute(input: SearchProgramsInput): Promise<{ data: ProgramSearchItem[]; total: number }> {
    const profile = toProfile(input)
    const result = await this.programRepository.search({
      q: input.q,
      countryCodes: input.countryCodes,
      degreeLevels: input.degreeLevels,
      fieldsOfStudy: input.fieldsOfStudy,
      ...(input.eligibleOnly && eligibilityFilters(profile)),
      sortBy: input.sortBy ?? 'universityName',
      sortOrder: input.sortOrder ?? 'asc',
      page: input.page ?? 1,
      pageSize: input.pageSize ?? 20,
    })

    return {
      data: result.data.map((program) => toItem(program, profile)),
      total: result.total,
    }
  }

  async findById(id: string, profile: StudentProfile = {}): Promise<ProgramDetail> {
    const program = await this.programRepository.findById(id)
    if (!program) {
      throw new NotFoundException({
        code: ErrorCode.PROGRAM_NOT_FOUND,
        message: `Program ${id} not found`,
      })
    }
    const scholarships = await this.scholarshipRepository.findByProgramId(program.id)
    return {
      ...toItem(program, toProfile(profile)),
      scholarships,
      guide: programApplicationGuide(program.countryCode, program.degreeLevel),
    }
  }
}

function toItem(program: UniversityProgram, profile: StudentProfile): ProgramSearchItem {
  return {
    program,
    ...toMatch(program.eligibility, profile),
  }
}
