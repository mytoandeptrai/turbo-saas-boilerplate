import { ApiProperty } from '@nestjs/swagger'

import {
  AgencyCheck,
  LaborAgencyStatus,
  LaborProgramType,
  LaborSourceType,
} from '@/modules/labor-export/domain/enums/labor.enums'
import { OffsetListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

import type { JobOrderItem } from '@/modules/labor-export/application/use-cases/search-labor.use-case'
import type { LaborAgency } from '@/modules/labor-export/domain/models/labor-agency'
import type { LaborProgram } from '@/modules/labor-export/domain/models/labor-program'

const nullableString = { type: String, nullable: true } as const
const nullableInt = { type: 'integer', nullable: true } as const
const nullableDay = { type: String, format: 'date', nullable: true } as const

export class LaborProgramDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty({ example: 'kr-eps' }) slug: string
  @ApiProperty({ example: 'KR', description: 'ISO 3166-1 alpha-2' }) country: string
  @ApiProperty() name: string
  @ApiProperty({ enum: LaborProgramType, enumName: 'LaborProgramType' })
  programType: LaborProgramType
  @ApiProperty({ type: [String] }) industries: string[]
  @ApiProperty(nullableInt) minAge: number | null
  @ApiProperty(nullableInt) maxAge: number | null
  @ApiProperty(nullableString) educationMin: string | null
  @ApiProperty(nullableString) languageRequirement: string | null
  @ApiProperty(nullableString) salary: string | null
  @ApiProperty(nullableString) cost: string | null
  @ApiProperty(nullableString) contractDuration: string | null
  @ApiProperty(nullableString) operator: string | null
  @ApiProperty() sourceUrl: string
  @ApiProperty({ enum: LaborSourceType, enumName: 'LaborSourceType' })
  sourceType: LaborSourceType
  @ApiProperty() summaryMd: string
  @ApiProperty({ type: [String] }) steps: string[]
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastCrawledAt: string | null

  static from(program: LaborProgram): LaborProgramDto {
    const { updatedAt: _updatedAt, lastCrawledAt, ...rest } = program
    return { ...rest, lastCrawledAt: lastCrawledAt?.toISOString() ?? null }
  }
}

export class LaborProgramListResponseDto {
  @ApiProperty({ type: [LaborProgramDto] }) data: LaborProgramDto[]
}

export class LaborAgencyDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty({ example: 'VNM000004' }) registryNumber: string
  @ApiProperty({ example: 'OTIT', description: 'Registry the entry comes from' })
  registry: string
  @ApiProperty({ example: 'JP', description: 'Country the organisation may send workers to' })
  country: string
  @ApiProperty() name: string
  @ApiProperty(nullableString) address: string | null
  @ApiProperty(nullableString) website: string | null
  @ApiProperty({ enum: LaborAgencyStatus, enumName: 'LaborAgencyStatus' })
  status: LaborAgencyStatus
  @ApiProperty(nullableDay) approvedOn: string | null
  @ApiProperty(nullableDay) removedOn: string | null
  @ApiProperty() sourceUrl: string
  @ApiProperty({ format: 'date-time' }) lastVerifiedAt: string

  static from(agency: LaborAgency): LaborAgencyDto {
    return { ...agency, lastVerifiedAt: agency.lastVerifiedAt.toISOString() }
  }
}

export class LaborAgencyListResponseDto extends OffsetListResponseDto<LaborAgencyDto> {
  @ApiProperty({ type: [LaborAgencyDto] }) declare data: LaborAgencyDto[]
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When the registries were last copied from their source',
  })
  lastVerifiedAt: string | null
}

export class AgencyCheckDto {
  @ApiProperty({ enum: AgencyCheck, enumName: 'AgencyCheck' }) check: AgencyCheck
  @ApiProperty({ type: LaborAgencyDto, nullable: true }) agency: LaborAgencyDto | null
}

export class LaborJobOrderDto {
  @ApiProperty({ format: 'uuid' }) id: string
  @ApiProperty() sourceUrl: string
  @ApiProperty() sourceName: string
  @ApiProperty({ enum: LaborSourceType, enumName: 'LaborSourceType' })
  sourceType: LaborSourceType
  @ApiProperty() title: string
  @ApiProperty({ example: 'JP' }) country: string
  @ApiProperty(nullableString) industry: string | null
  @ApiProperty(nullableString) location: string | null
  @ApiProperty(nullableInt) openings: number | null
  @ApiProperty(nullableString) salary: string | null
  @ApiProperty(nullableInt) minAge: number | null
  @ApiProperty(nullableInt) maxAge: number | null
  @ApiProperty(nullableString) gender: string | null
  @ApiProperty(nullableString) contractDuration: string | null
  @ApiProperty(nullableString) employer: string | null
  @ApiProperty(nullableString) agencyName: string | null
  @ApiProperty(nullableDay) deadline: string | null
  @ApiProperty(nullableDay) interviewDate: string | null
  @ApiProperty() summary: string
  @ApiProperty({ format: 'date-time' }) lastCrawledAt: string
  @ApiProperty({ description: 'Past its deadline, or no longer shown by its source' })
  expired: boolean
  @ApiProperty({ type: AgencyCheckDto }) agencyCheck: AgencyCheckDto

  static from({ order, expired, agency }: JobOrderItem): LaborJobOrderDto {
    return {
      ...order,
      lastCrawledAt: order.lastCrawledAt.toISOString(),
      expired,
      agencyCheck: {
        check: agency.check,
        agency: agency.agency ? LaborAgencyDto.from(agency.agency) : null,
      },
    }
  }
}

export class LaborJobOrderListResponseDto extends OffsetListResponseDto<LaborJobOrderDto> {
  @ApiProperty({ type: [LaborJobOrderDto] }) declare data: LaborJobOrderDto[]
}
