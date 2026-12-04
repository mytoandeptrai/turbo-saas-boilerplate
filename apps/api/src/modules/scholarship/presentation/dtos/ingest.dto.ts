import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsBoolean, IsIn, IsInt, IsOptional, IsUrl, Max, Min } from 'class-validator'

import { SourceKind } from '@/modules/scholarship/application/ports/source-catalog.port'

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

  @ApiPropertyOptional({
    example: false,
    description: 'Extract again even when the page content has not changed',
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean
}

export class IngestResponseDto {
  @ApiProperty({
    type: String,
    isArray: true,
    description: 'URLs queued for ingestion, in processing order',
  })
  accepted: string[]
}
