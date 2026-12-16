import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator'

import { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import { CsvArray, QueryBoolean } from '@/modules/scholarship/presentation/dtos/query.transforms'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

import type { ScholarshipSortField } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { ProgramSortField } from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { GpaScale } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

const SCHOLARSHIP_SORT_FIELDS = ['deadline', 'title', 'monthlyStipendAmount', 'lastCrawledAt']
const PROGRAM_SORT_FIELDS = ['universityName', 'programName', 'annualTuition']

/** Optional student profile used to categorize results as Safety / Target / Reach. */
export class StudentProfileQueryDto {
  @ApiPropertyOptional({ example: 8.2, description: 'Student GPA; requires gpaScale' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  gpa?: number

  @ApiPropertyOptional({ enum: [4, 10], example: 10, description: 'Scale the GPA is on' })
  @IsOptional()
  @Type(() => Number)
  @IsIn([4, 10])
  gpaScale?: GpaScale

  @ApiPropertyOptional({ example: 6.5, description: 'Student overall IELTS band' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(9)
  ielts?: number

  @ApiPropertyOptional({ example: 90, description: 'Student TOEFL iBT score' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(120)
  toefl?: number

  @ApiPropertyOptional({ example: 3, description: 'Years of full-time work experience' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  workExpYears?: number

  @ApiPropertyOptional({ example: 27, description: 'Student age in years' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(80)
  age?: number
}

class DirectoryQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ example: 'taiwan' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  q?: string

  @ApiPropertyOptional({
    type: [String],
    example: ['TW', 'KR'],
    description: 'Destination ISO 3166-1 alpha-2 codes (comma separated)',
  })
  @IsOptional()
  @CsvArray({ upperCase: true })
  @IsArray()
  @Matches(/^[A-Z]{2}$/, { each: true })
  countryCodes?: string[]

  @ApiPropertyOptional({ enum: DegreeLevel, isArray: true })
  @IsOptional()
  @CsvArray({ upperCase: true })
  @IsArray()
  @IsIn(Object.values(DegreeLevel), { each: true })
  degreeLevels?: DegreeLevel[]

  @ApiPropertyOptional({
    enum: FieldOfStudy,
    isArray: true,
    description: 'Scholarships open to every field always match',
  })
  @IsOptional()
  @CsvArray({ upperCase: true })
  @IsArray()
  @IsIn(Object.values(FieldOfStudy), { each: true })
  fieldsOfStudy?: FieldOfStudy[]

  @ApiPropertyOptional({ example: 8.2, description: 'Student GPA; requires gpaScale' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(10)
  gpa?: number

  @ApiPropertyOptional({ enum: [4, 10], example: 10, description: 'Scale the GPA is on' })
  @IsOptional()
  @Type(() => Number)
  @IsIn([4, 10])
  gpaScale?: GpaScale

  @ApiPropertyOptional({ example: 6.5, description: 'Student overall IELTS band' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(9)
  ielts?: number

  @ApiPropertyOptional({ example: 90, description: 'Student TOEFL iBT score' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(120)
  toefl?: number

  @ApiPropertyOptional({ example: 3, description: 'Years of full-time work experience' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(50)
  workExpYears?: number

  @ApiPropertyOptional({ example: 27, description: 'Student age in years' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(15)
  @Max(80)
  age?: number

  @ApiPropertyOptional({
    description:
      'Keep only results whose GPA, IELTS and work experience requirements the profile meets',
  })
  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  eligibleOnly?: boolean

  @ApiPropertyOptional({ enum: ['asc', 'desc'] })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc'
}

export class ScholarshipQueryDto extends DirectoryQueryDto {
  @ApiPropertyOptional({ enum: FundingType, isArray: true })
  @IsOptional()
  @CsvArray({ upperCase: true })
  @IsArray()
  @IsIn(Object.values(FundingType), { each: true })
  fundingTypes?: FundingType[]

  @ApiPropertyOptional({
    enum: FundingType,
    description: 'Least generous funding tier to include (FULL_RIDE is the most generous)',
  })
  @IsOptional()
  @IsIn(Object.values(FundingType))
  minFundingTier?: FundingType

  @ApiPropertyOptional({ enum: SCHOLARSHIP_SORT_FIELDS })
  @IsOptional()
  @IsIn(SCHOLARSHIP_SORT_FIELDS)
  sortBy?: ScholarshipSortField
}

export class ProgramQueryDto extends DirectoryQueryDto {
  @ApiPropertyOptional({ enum: PROGRAM_SORT_FIELDS })
  @IsOptional()
  @IsIn(PROGRAM_SORT_FIELDS)
  sortBy?: ProgramSortField
}

export class NetCostQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'Scholarship to apply; omit for the self-funded cost',
  })
  @IsOptional()
  @Matches(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, {
    message: 'scholarshipId must be a UUID',
  })
  scholarshipId?: string

  @ApiPropertyOptional({ example: 'VND', description: 'Currency of the "selected" breakdown' })
  @IsOptional()
  @Type(() => String)
  @Matches(/^[A-Za-z]{3}$/, { message: 'currency must be a 3-letter ISO 4217 code' })
  currency?: string
}
