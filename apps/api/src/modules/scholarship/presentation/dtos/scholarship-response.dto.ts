import { ApiProperty } from '@nestjs/swagger'

import { ApplicationStatus } from '@/modules/scholarship/domain/enums/application-status.enum'
import { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import { IntakeSemester } from '@/modules/scholarship/domain/enums/intake-semester.enum'
import { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'
import { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'
import {
  MatchCriterion,
  MatchReasonStatus,
} from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'
import { ApplicationGuideDto } from '@/modules/scholarship/presentation/dtos/application-guide.dto'
import { OffsetListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

import type { NetCostResult } from '@/modules/scholarship/application/use-cases/calculate-net-cost.use-case'
import type {
  ProgramDetail,
  ProgramSearchItem,
} from '@/modules/scholarship/application/use-cases/search-programs.use-case'
import type {
  ScholarshipDetail,
  ScholarshipSearchItem,
} from '@/modules/scholarship/application/use-cases/search-scholarships.use-case'
import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'
import type { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'
import type { NetCostBreakdown } from '@/modules/scholarship/domain/value-objects/net-cost.vo'

function toDateOnly(date: Date | null): string | null {
  return date ? date.toISOString().slice(0, 10) : null
}

export class EligibilityDto {
  @ApiProperty({ type: Number, nullable: true, example: 3 })
  minGpa: number | null

  @ApiProperty({ type: Number, nullable: true, enum: [4, 10], example: 4 })
  gpaScale: number | null

  @ApiProperty({ type: Number, nullable: true, example: 6.5 })
  minIelts: number | null

  @ApiProperty({ type: Number, nullable: true, example: 80 })
  minToefl: number | null

  @ApiProperty({ type: Number, nullable: true, example: 2 })
  minWorkExpYears: number | null

  @ApiProperty({ description: 'Selection weighs professional experience' })
  valuesWorkExperience: boolean

  @ApiProperty({ type: Number, nullable: true, example: 35 })
  maxAge: number | null

  static fromDomain(eligibility: EligibilityThresholds): EligibilityDto {
    return {
      minGpa: eligibility.minGpa,
      gpaScale: eligibility.gpaScale,
      minIelts: eligibility.minIelts,
      minToefl: eligibility.minToefl,
      minWorkExpYears: eligibility.minWorkExpYears,
      valuesWorkExperience: eligibility.valuesWorkExperience,
      maxAge: eligibility.maxAge,
    }
  }
}

export class MatchReasonDto {
  @ApiProperty({ enum: MatchCriterion })
  criterion: MatchCriterion

  @ApiProperty({
    enum: MatchReasonStatus,
    description: 'ADVANTAGE: nothing is required, but the selection favours what the student has',
  })
  status: MatchReasonStatus

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Threshold on the scale of the student value; null when nothing is required',
  })
  required: number | null

  @ApiProperty({ description: 'The student value that was judged' })
  actual: number
}

export class ScholarshipDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ example: 'taiwan-moe-scholarship' })
  slug: string

  @ApiProperty()
  title: string

  @ApiProperty({ enum: ScholarshipProvider })
  provider: ScholarshipProvider

  @ApiProperty({ example: 'TW' })
  countryCode: string

  @ApiProperty({ type: String, nullable: true })
  description: string | null

  @ApiProperty({ enum: FundingType })
  fundingType: FundingType

  @ApiProperty({ example: 'TWD' })
  currency: string

  @ApiProperty({ enum: DegreeLevel, isArray: true })
  degreeLevels: DegreeLevel[]

  @ApiProperty({
    enum: FieldOfStudy,
    isArray: true,
    description: 'Empty when the scholarship is open to every field',
  })
  fieldsOfStudy: FieldOfStudy[]

  @ApiProperty()
  coversTuition: boolean

  @ApiProperty({ example: 100, description: 'Share of tuition waived, 0-100' })
  tuitionCoveragePercent: number

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 80_000,
    description: 'Most tuition waived per year, in the scholarship currency',
  })
  annualTuitionWaiverCap: number | null

  @ApiProperty()
  coversAccommodation: boolean

  @ApiProperty({ type: Number, nullable: true, example: 20_000 })
  monthlyStipendAmount: number | null

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'number' },
    example: { BACHELOR: 15_000, MASTER: 20_000 },
    description: 'Monthly stipend for the degree levels where it differs',
  })
  monthlyStipendByDegree: Partial<Record<DegreeLevel, number>>

  @ApiProperty()
  coversHealthInsurance: boolean

  @ApiProperty()
  coversAirfare: boolean

  @ApiProperty({ type: String, format: 'date', nullable: true })
  applicationStart: string | null

  @ApiProperty({ type: String, format: 'date', nullable: true })
  deadline: string | null

  @ApiProperty({ type: Number, nullable: true, example: 2027 })
  intakeYear: number | null

  @ApiProperty({ enum: IntakeSemester, nullable: true })
  intakeSemester: IntakeSemester | null

  @ApiProperty()
  requiresNomination: boolean

  @ApiProperty({ type: () => EligibilityDto })
  eligibility: EligibilityDto

  @ApiProperty()
  sourceUrl: string

  @ApiProperty()
  lastCrawledAt: Date

  static fromDomain(scholarship: Scholarship): ScholarshipDto {
    return {
      id: scholarship.id,
      slug: scholarship.slug,
      title: scholarship.title,
      provider: scholarship.provider,
      countryCode: scholarship.countryCode,
      description: scholarship.description,
      fundingType: scholarship.fundingType,
      currency: scholarship.currency,
      degreeLevels: scholarship.degreeLevels,
      fieldsOfStudy: scholarship.fieldsOfStudy,
      ...scholarship.coverage,
      applicationStart: toDateOnly(scholarship.applicationStart),
      deadline: toDateOnly(scholarship.deadline),
      intakeYear: scholarship.intakeYear,
      intakeSemester: scholarship.intakeSemester,
      requiresNomination: scholarship.requiresNomination,
      eligibility: EligibilityDto.fromDomain(scholarship.eligibility),
      sourceUrl: scholarship.sourceUrl,
      lastCrawledAt: scholarship.lastCrawledAt,
    }
  }
}

export class ProgramDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  slug: string

  @ApiProperty()
  universityName: string

  @ApiProperty({ example: 'TW' })
  countryCode: string

  @ApiProperty()
  city: string

  @ApiProperty()
  programName: string

  @ApiProperty({ enum: DegreeLevel })
  degreeLevel: DegreeLevel

  @ApiProperty({ enum: FieldOfStudy, nullable: true })
  fieldOfStudy: FieldOfStudy | null

  @ApiProperty({ example: 24 })
  durationMonths: number

  @ApiProperty()
  annualTuition: number

  @ApiProperty({ example: 'TWD' })
  tuitionCurrency: string

  @ApiProperty()
  estimatedAnnualLivingCost: number

  @ApiProperty({ example: 'TWD' })
  livingCostCurrency: string

  @ApiProperty({ type: () => EligibilityDto })
  eligibility: EligibilityDto

  static fromDomain(program: UniversityProgram): ProgramDto {
    return { ...program, eligibility: EligibilityDto.fromDomain(program.eligibility) }
  }
}

export class ScholarshipListItemDto extends ScholarshipDto {
  @ApiProperty({ enum: ApplicationStatus })
  applicationStatus: ApplicationStatus

  @ApiProperty({
    enum: MatchCategory,
    nullable: true,
    description: 'Null when no student profile was supplied',
  })
  matchCategory: MatchCategory | null

  @ApiProperty({ type: () => MatchReasonDto, isArray: true })
  matchReasons: MatchReasonDto[]

  static fromItem(item: ScholarshipSearchItem): ScholarshipListItemDto {
    return {
      ...ScholarshipDto.fromDomain(item.scholarship),
      applicationStatus: item.applicationStatus,
      matchCategory: item.matchCategory,
      matchReasons: item.matchReasons,
    }
  }
}

export class ScholarshipDetailDto extends ScholarshipListItemDto {
  @ApiProperty({ type: () => ProgramDto, isArray: true })
  programs: ProgramDto[]

  @ApiProperty({
    type: ApplicationGuideDto,
    nullable: true,
    description: 'How to apply, step by step',
  })
  guide: ApplicationGuideDto | null

  static fromDetail(detail: ScholarshipDetail): ScholarshipDetailDto {
    return {
      ...ScholarshipListItemDto.fromItem(detail),
      programs: detail.programs.map((program) => ProgramDto.fromDomain(program)),
      guide: detail.guide,
    }
  }
}

export class ProgramListItemDto extends ProgramDto {
  @ApiProperty({
    enum: MatchCategory,
    nullable: true,
    description: 'Null when no student profile was supplied',
  })
  matchCategory: MatchCategory | null

  @ApiProperty({ type: () => MatchReasonDto, isArray: true })
  matchReasons: MatchReasonDto[]

  static fromItem(item: ProgramSearchItem): ProgramListItemDto {
    return {
      ...ProgramDto.fromDomain(item.program),
      matchCategory: item.matchCategory,
      matchReasons: item.matchReasons,
    }
  }
}

export class ProgramDetailDto extends ProgramListItemDto {
  @ApiProperty({ type: () => ScholarshipDto, isArray: true })
  scholarships: ScholarshipDto[]

  @ApiProperty({
    type: ApplicationGuideDto,
    nullable: true,
    description: 'How to apply, step by step',
  })
  guide: ApplicationGuideDto | null

  static fromDetail(detail: ProgramDetail): ProgramDetailDto {
    return {
      ...ProgramListItemDto.fromItem(detail),
      scholarships: detail.scholarships.map((scholarship) =>
        ScholarshipDto.fromDomain(scholarship),
      ),
      guide: detail.guide,
    }
  }
}

export class ScholarshipListResponseDto extends OffsetListResponseDto<ScholarshipListItemDto> {
  @ApiProperty({ type: () => ScholarshipListItemDto, isArray: true })
  declare data: ScholarshipListItemDto[]
}

export class ProgramListResponseDto extends OffsetListResponseDto<ProgramListItemDto> {
  @ApiProperty({ type: () => ProgramListItemDto, isArray: true })
  declare data: ProgramListItemDto[]
}

export class NetCostBreakdownDto implements NetCostBreakdown {
  @ApiProperty({ example: 'VND' })
  currency: string

  @ApiProperty()
  annualTuition: number

  @ApiProperty({ description: 'Tuition waived by the scholarship per year' })
  annualTuitionWaiver: number

  @ApiProperty()
  annualLivingCost: number

  @ApiProperty()
  annualStipend: number

  @ApiProperty({ description: 'Tuition waiver plus stipend' })
  annualTotalAid: number

  @ApiProperty({
    description: 'Tuition + living cost - total aid; negative when aid exceeds costs',
  })
  annualNetCost: number

  @ApiProperty({ description: 'What the student pays per year, never below zero' })
  annualOutOfPocket: number

  @ApiProperty({ description: 'Aid left over after all costs per year' })
  annualSurplus: number

  @ApiProperty({ description: 'Net cost over the full program duration' })
  totalNetCost: number
}

export class NetCostResponseDto {
  @ApiProperty({ type: () => ProgramDto })
  program: ProgramDto

  @ApiProperty({ type: () => ScholarshipDto, nullable: true })
  scholarship: ScholarshipDto | null

  @ApiProperty({ type: () => NetCostBreakdownDto, description: 'In the tuition currency' })
  local: NetCostBreakdownDto

  @ApiProperty({ type: () => NetCostBreakdownDto })
  vnd: NetCostBreakdownDto

  @ApiProperty({ type: () => NetCostBreakdownDto, description: 'In the requested currency' })
  selected: NetCostBreakdownDto

  @ApiProperty({ type: [String], example: ['EUR', 'USD', 'VND'] })
  supportedCurrencies: string[]

  static fromResult(result: NetCostResult): NetCostResponseDto {
    return {
      ...result,
      program: ProgramDto.fromDomain(result.program),
      scholarship: result.scholarship ? ScholarshipDto.fromDomain(result.scholarship) : null,
    }
  }
}
