import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator'

import { CrawlSource } from '@/modules/crawlers/domain/enums/crawl-source.enum'
import { OffsetListResponseDto } from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const CRAWL_LOG_STATUSES = ['RUNNING', 'SUCCESS', 'FAILED', 'PARSE_ERROR'] as const
const LLM_PROVIDERS = ['GEMINI', 'DEEPSEEK', 'COARENA', 'CROWLLM', 'NUMES'] as const

export class TriggerCrawlRequestDto {
  @ApiProperty({ enum: CrawlSource, example: CrawlSource.GOV_SEEDS })
  @IsIn(Object.values(CrawlSource))
  source: CrawlSource

  @ApiPropertyOptional({
    example: 5,
    description:
      'Posts to take from the scholars4dev sitemap, newest first (default 5). ' +
      'Government seeds and visa feeds always run in full.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number
}

export class TriggerCrawlResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Crawler log row that tracks this run; follow it through GET /v1/crawlers/logs',
  })
  crawlerLogId: string
}

export class CrawlerLogDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ description: 'Page crawled, or "run:<source>" on the row of a whole run' })
  targetUrl: string

  @ApiProperty({ enum: CRAWL_LOG_STATUSES })
  status: (typeof CRAWL_LOG_STATUSES)[number]

  @ApiProperty({ enum: LLM_PROVIDERS, nullable: true })
  providerUsed: string | null

  @ApiProperty()
  recordsIngested: number

  @ApiProperty({ type: String, nullable: true })
  errorDetails: string | null

  @ApiProperty()
  runDurationMs: number

  @ApiProperty({
    enum: CrawlSource,
    nullable: true,
    description: 'Set on the row of a background run; null on per-page rows',
  })
  source: CrawlSource | null

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Pages the run will crawl; null until its feeds are listed',
  })
  pagesTotal: number | null

  @ApiProperty({ type: Number, nullable: true })
  pagesProcessed: number | null

  @ApiProperty()
  createdAt: Date
}

export class CrawlerLogListResponseDto extends OffsetListResponseDto<CrawlerLogDto> {
  @ApiProperty({ type: () => CrawlerLogDto, isArray: true })
  declare data: CrawlerLogDto[]

  @ApiProperty({ description: 'Background runs in progress' })
  running: number
}
