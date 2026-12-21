import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsOptional } from 'class-validator'

import {
  IsInField,
  IsIntField,
  MaxField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

export class TransactionQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ enum: ['settled', 'not_charged', 'failed'] })
  @IsOptional()
  @IsInField(['settled', 'not_charged', 'failed'])
  status?: string

  @ApiPropertyOptional({ enum: ['api_call', 'credit_call', 'credit_topup', 'order'] })
  @IsOptional()
  @IsInField(['api_call', 'credit_call', 'credit_topup', 'order'])
  kind?: string
}

export class ReportQueryDto {
  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @Type(() => Number)
  @IsIntField()
  @MinField(1)
  @MaxField(90)
  days?: number = 30
}

export class UpdateSettingsDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(5000)
  platformFeeBps?: number
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(5000)
  signetFeeBps?: number
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  commissionBps?: number
}
