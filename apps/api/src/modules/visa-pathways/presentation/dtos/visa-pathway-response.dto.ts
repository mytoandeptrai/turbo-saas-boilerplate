import { ApiProperty } from '@nestjs/swagger'

import {
  CriterionResult,
  MatchVerdict,
} from '@/modules/visa-pathways/domain/enums/match-verdict.enum'
import { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import { VisaPathwayStatus } from '@/modules/visa-pathways/domain/enums/visa-pathway-status.enum'
import { OffsetListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'
import type { VisaAssessment } from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'

export class FinancialProofDto {
  @ApiProperty({ example: 5000 })
  amount: number

  @ApiProperty({ example: 'AUD', description: 'ISO 4217' })
  currency: string
}

export class CriteriaResultsDto {
  @ApiProperty({ enum: CriterionResult })
  age: CriterionResult

  @ApiProperty({ enum: CriterionResult })
  education: CriterionResult

  @ApiProperty({ enum: CriterionResult })
  english: CriterionResult

  @ApiProperty({ enum: CriterionResult })
  funds: CriterionResult
}

export class VisaAssessmentDto {
  @ApiProperty({ enum: MatchVerdict })
  verdict: MatchVerdict

  @ApiProperty({ type: CriteriaResultsDto })
  criteria: CriteriaResultsDto

  @ApiProperty({ example: 0, description: 'VND still missing to reach the proof of funds' })
  fundsShortfallVnd: number

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Years before the applicant passes the upper age limit',
  })
  yearsLeft: number | null

  @ApiProperty({
    type: String,
    isArray: true,
    description: 'Caveats: ballot odds, filled quota, criteria to verify',
  })
  notes: string[]

  static from(assessment: VisaAssessment): VisaAssessmentDto {
    return { ...assessment, criteria: { ...assessment.criteria } }
  }
}

export class VisaGuideLinkDto {
  @ApiProperty()
  label: string

  @ApiProperty()
  url: string
}

export class VisaGuideStepDto {
  @ApiProperty()
  title: string

  @ApiProperty()
  detail: string

  @ApiProperty({ type: String, nullable: true })
  duration: string | null

  @ApiProperty({ type: String, nullable: true })
  cost: string | null

  @ApiProperty({ type: String, isArray: true })
  tips: string[]

  @ApiProperty({ type: VisaGuideLinkDto, nullable: true })
  link: VisaGuideLinkDto | null
}

export class VisaGuideDocumentDto {
  @ApiProperty()
  name: string

  @ApiProperty({ type: String, nullable: true })
  note: string | null

  @ApiProperty({ description: 'False when only requested in some cases' })
  required: boolean
}

export class VisaGuideFormSectionDto {
  @ApiProperty()
  section: string

  @ApiProperty()
  guidance: string
}

export class VisaGuideFormDto {
  @ApiProperty()
  name: string

  @ApiProperty({ description: 'Portal or office the form is filled in at' })
  where: string

  @ApiProperty({ type: String, nullable: true })
  url: string | null

  @ApiProperty({ type: VisaGuideFormSectionDto, isArray: true })
  sections: VisaGuideFormSectionDto[]
}

export class VisaGuideDto {
  @ApiProperty({ type: String, nullable: true })
  fee: string | null

  @ApiProperty({ type: String, nullable: true })
  processingTime: string | null

  @ApiProperty({ type: VisaGuideStepDto, isArray: true })
  steps: VisaGuideStepDto[]

  @ApiProperty({ type: VisaGuideDocumentDto, isArray: true })
  documents: VisaGuideDocumentDto[]

  @ApiProperty({ type: VisaGuideFormDto, isArray: true })
  forms: VisaGuideFormDto[]

  @ApiProperty({ type: VisaGuideLinkDto, isArray: true })
  sources: VisaGuideLinkDto[]

  @ApiProperty({ example: '2026-12-04', description: 'Date last checked against the sources' })
  reviewedAt: string
}

export class VisaPathwayDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ example: 'au-462-work-and-holiday' })
  slug: string

  @ApiProperty({ example: 'AU', description: 'ISO 3166-1 alpha-2' })
  country: string

  @ApiProperty({ example: '462 - Work and Holiday' })
  visaSubclass: string

  @ApiProperty({ enum: VisaCategory })
  category: VisaCategory

  @ApiProperty({ type: Number, nullable: true, example: 18 })
  minAge: number | null

  @ApiProperty({ type: Number, nullable: true, example: 30 })
  maxAge: number | null

  @ApiProperty({ type: String, nullable: true })
  educationMin: string | null

  @ApiProperty({ type: String, nullable: true, example: 'IELTS 4.5+ or PTE 30+' })
  englishRequirement: string | null

  @ApiProperty({ example: 87_500_000, description: 'Minimum proof of funds in VND' })
  financialProofMinVnd: number

  @ApiProperty({
    type: FinancialProofDto,
    nullable: true,
    description: 'Proof of funds in the currency the authority states it in',
  })
  financialProof: FinancialProofDto | null

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Declaration of commitment from a sponsor in Germany',
    description: 'What the authority accepts instead of own funds',
  })
  financialProofAlternative: string | null

  @ApiProperty({ type: Number, nullable: true, example: 1500 })
  quotaPerYear: number | null

  @ApiProperty({ enum: VisaPathwayStatus })
  status: VisaPathwayStatus

  @ApiProperty()
  officialUrl: string

  @ApiProperty({ description: 'Markdown summary' })
  summaryMd: string

  @ApiProperty({ type: String, isArray: true, description: 'Application steps, in order' })
  processingSteps: string[]

  @ApiProperty({
    type: VisaGuideDto,
    nullable: true,
    description: 'Step-by-step walkthrough, null when none has been reviewed yet',
  })
  guide: VisaGuideDto | null

  @ApiProperty()
  updatedAt: Date

  @ApiProperty({
    type: VisaAssessmentDto,
    nullable: true,
    description: 'Null when no applicant detail was supplied',
  })
  assessment: VisaAssessmentDto | null

  static from(pathway: VisaPathway, assessment: VisaAssessment | null): VisaPathwayDto {
    const { ageRange, ...rest } = pathway
    return {
      ...rest,
      minAge: ageRange.min,
      maxAge: ageRange.max,
      assessment: assessment ? VisaAssessmentDto.from(assessment) : null,
    }
  }
}

export class VisaPathwayListResponseDto extends OffsetListResponseDto<VisaPathwayDto> {
  @ApiProperty({ type: () => VisaPathwayDto, isArray: true })
  declare data: VisaPathwayDto[]
}

export class VisaPathwayMatchResponseDto {
  @ApiProperty({
    type: VisaPathwayDto,
    isArray: true,
    description: 'Every pathway with its assessment, best verdict first',
  })
  data: VisaPathwayDto[]
}

export class IngestVisaResponseDto {
  @ApiProperty({
    type: String,
    isArray: true,
    description: 'URLs queued for ingestion, in processing order',
  })
  accepted: string[]
}
