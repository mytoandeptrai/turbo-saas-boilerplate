import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import {
  IsArray,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsUrl,
  Matches,
  Max,
  Min,
} from 'class-validator'

import { EducationLevel } from '@/modules/visa-pathways/domain/enums/education-level.enum'
import { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import { UpperCsvArray } from '@/modules/visa-pathways/presentation/dtos/query.transforms'

const COUNTRY_CODE = /^[A-Z]{2}$/

/**
 * Optional applicant details; a pathway is judged only on what is supplied.
 * Accepted in a request body only, so ages and funds never reach URLs or access logs.
 */
export class ApplicantProfileDto {
  @ApiPropertyOptional({ example: 24, description: 'Applicant age in years' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  age?: number

  @ApiPropertyOptional({ enum: EducationLevel, description: 'Highest completed education' })
  @IsOptional()
  @IsIn(Object.values(EducationLevel))
  educationLevel?: EducationLevel

  @ApiPropertyOptional({ example: 6, description: 'Overall IELTS band' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(9)
  ielts?: number

  @ApiPropertyOptional({ example: 50, description: 'PTE Academic overall score' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(10)
  @Max(90)
  pte?: number

  @ApiPropertyOptional({ example: 150_000_000, description: 'Available funds in VND' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  availableFundsVnd?: number
}

export class VisaPathwayQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20

  @ApiPropertyOptional({
    type: String,
    isArray: true,
    example: ['AU', 'NZ'],
    description: 'Target countries (ISO 3166-1 alpha-2), comma-separated or repeated',
  })
  @IsOptional()
  @UpperCsvArray()
  @IsArray()
  @Matches(COUNTRY_CODE, { each: true })
  countries?: string[]

  @ApiPropertyOptional({ enum: VisaCategory, isArray: true })
  @IsOptional()
  @UpperCsvArray()
  @IsArray()
  @IsIn(Object.values(VisaCategory), { each: true })
  categories?: VisaCategory[]
}

export class MatchVisaPathwaysRequestDto extends ApplicantProfileDto {
  @ApiPropertyOptional({
    type: String,
    isArray: true,
    example: ['AU', 'DE'],
    description: 'Limit the match to these countries (ISO 3166-1 alpha-2)',
  })
  @IsOptional()
  @IsArray()
  @Matches(COUNTRY_CODE, { each: true })
  targetCountries?: string[]
}

export class IngestVisaRequestDto {
  @ApiPropertyOptional({
    example: 'https://www.immigration.govt.nz/visas/post-study-work-visa/',
    description: 'Ingest this single official page; omit to ingest every seed source',
  })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url?: string
}
