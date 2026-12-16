import { ApiProperty } from '@nestjs/swagger'

import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'

export class GuideLinkDto {
  @ApiProperty()
  label: string

  @ApiProperty()
  url: string
}

export class GuideSourceDto extends GuideLinkDto {
  @ApiProperty({ description: 'False for third-party guides' })
  official: boolean
}

export class ApplicationGuideStepDto {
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

  @ApiProperty({ type: GuideLinkDto, nullable: true })
  link: GuideLinkDto | null
}

export class ApplicationGuideDocumentDto {
  @ApiProperty()
  name: string

  @ApiProperty({ type: String, nullable: true })
  note: string | null

  @ApiProperty({ description: 'False when only some applicants need it' })
  required: boolean
}

export class ApplicationGuideDto {
  @ApiProperty({
    enum: GuideOrigin,
    enumName: 'GuideOrigin',
    description:
      'CURATED: written by hand; EXTRACTED: taken from the source page; GENERAL: the usual route for the country',
  })
  origin: GuideOrigin

  @ApiProperty({ type: String, nullable: true })
  timeline: string | null

  @ApiProperty({ type: GuideLinkDto, nullable: true })
  applyAt: GuideLinkDto | null

  @ApiProperty({ type: ApplicationGuideStepDto, isArray: true })
  steps: ApplicationGuideStepDto[]

  @ApiProperty({ type: ApplicationGuideDocumentDto, isArray: true })
  documents: ApplicationGuideDocumentDto[]

  @ApiProperty({ type: GuideSourceDto, isArray: true })
  sources: GuideSourceDto[]

  @ApiProperty({ type: String, nullable: true, example: '2026-12-04' })
  reviewedAt: string | null
}
