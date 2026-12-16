import { ApiPropertyOptional } from '@nestjs/swagger'
import { Transform, Type } from 'class-transformer'
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator'

import {
  LaborAgencyStatus,
  LaborProgramType,
  LaborSourceType,
} from '@/modules/labor-export/domain/enums/labor.enums'

const COUNTRY_CODE = /^[A-Z]{2}$/

/** Accepts `a,b` as well as repeated `?key=a&key=b` query parameters, upper-cased. */
function UpperCsvArray() {
  return Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') return
    return (Array.isArray(value) ? value : [value])
      .flatMap((item) => String(item).split(','))
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean)
  })
}

const TrimmedSearch = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined,
  )

class PageQueryDto {
  @ApiPropertyOptional({ example: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number

  @ApiPropertyOptional({ example: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number
}

export class LaborProgramQueryDto {
  @ApiPropertyOptional({ type: [String], example: ['JP', 'KR'] })
  @IsOptional()
  @UpperCsvArray()
  @IsArray()
  @Matches(COUNTRY_CODE, { each: true })
  countries?: string[]

  @ApiPropertyOptional({ enum: LaborProgramType })
  @IsOptional()
  @IsIn(Object.values(LaborProgramType))
  programType?: LaborProgramType
}

export class LaborJobOrderQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ type: [String], example: ['JP', 'TW'] })
  @IsOptional()
  @UpperCsvArray()
  @IsArray()
  @Matches(COUNTRY_CODE, { each: true })
  countries?: string[]

  @ApiPropertyOptional({ enum: LaborSourceType })
  @IsOptional()
  @IsIn(Object.values(LaborSourceType))
  sourceType?: LaborSourceType

  @ApiPropertyOptional({ description: 'Matches the title, industry, location and employer' })
  @IsOptional()
  @TrimmedSearch()
  @IsString()
  @MaxLength(100)
  search?: string

  @ApiPropertyOptional({ description: 'Also return orders past their deadline', default: false })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === true || value === 'true')
  @IsBoolean()
  includeExpired?: boolean
}

export class LaborAgencyQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Matches the name, registry number and address' })
  @IsOptional()
  @TrimmedSearch()
  @IsString()
  @MaxLength(100)
  search?: string

  @ApiPropertyOptional({ enum: LaborAgencyStatus })
  @IsOptional()
  @IsIn(Object.values(LaborAgencyStatus))
  status?: LaborAgencyStatus
}
