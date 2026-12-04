import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsInt, IsOptional, IsUrl, Max, Min } from 'class-validator'

import { CrawlStatus } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import { LlmProviderName } from '@/modules/scholarship/application/ports/llm-extractor.port'
import { SourceKind } from '@/modules/scholarship/application/ports/source-catalog.port'
import { OffsetListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

export class IngestRequestDto {
  @ApiPropertyOptional({
    enum: SourceKind,
    description: 'Ingest every URL of a known source; ignored when "url" is given',
  })
  @IsOptional()
  @IsIn(Object.values(SourceKind))
  source?: SourceKind

  @ApiPropertyOptional({
    example: 'https://stipendiumhungaricum.hu/apply/',
    description: 'Ingest this single page',
  })
  @IsOptional()
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url?: string

  @ApiPropertyOptional({ example: 5, description: 'Maximum pages to ingest for a source' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number
}

export class IngestResultDto {
  @ApiProperty()
  targetUrl: string

  @ApiProperty({ enum: CrawlStatus })
  status: CrawlStatus

  @ApiProperty({ description: 'True when the page was unchanged and the LLM was skipped' })
  unchanged: boolean

  @ApiProperty({ enum: LlmProviderName, nullable: true })
  providerUsed: LlmProviderName | null

  @ApiProperty()
  recordsIngested: number

  @ApiProperty({ type: String, nullable: true })
  errorDetails: string | null

  @ApiProperty()
  runDurationMs: number
}

export class IngestResponseDto {
  @ApiProperty({ type: () => IngestResultDto, isArray: true })
  results: IngestResultDto[]
}

export class CrawlerLogDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty()
  targetUrl: string

  @ApiProperty({ enum: CrawlStatus })
  status: CrawlStatus

  @ApiProperty({ enum: LlmProviderName, nullable: true })
  providerUsed: LlmProviderName | null

  @ApiProperty()
  recordsIngested: number

  @ApiProperty({ type: String, nullable: true })
  errorDetails: string | null

  @ApiProperty()
  runDurationMs: number

  @ApiProperty()
  createdAt: Date
}

export class CrawlerLogListResponseDto extends OffsetListResponseDto<CrawlerLogDto> {
  @ApiProperty({ type: () => CrawlerLogDto, isArray: true })
  declare data: CrawlerLogDto[]
}
