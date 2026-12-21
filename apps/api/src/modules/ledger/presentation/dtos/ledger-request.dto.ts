import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsISO8601, IsOptional } from 'class-validator'

import {
  IsInField,
  IsIntField,
  IsStringField,
  IsUUIDField,
  MaxField,
  MaxLengthField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'
import {
  OffsetPaginationDto,
  OptionalOffsetPaginationDto,
} from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

export class TransactionQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ enum: ['settled', 'not_charged', 'failed'] })
  @IsOptional()
  @IsInField(['settled', 'not_charged', 'failed'])
  status?: string

  @ApiPropertyOptional({ enum: ['api_call', 'credit_call', 'credit_topup', 'order'] })
  @IsOptional()
  @IsInField(['api_call', 'credit_call', 'credit_topup', 'order'])
  kind?: string

  @ApiPropertyOptional({
    description: 'Matches the payer, the transaction hash or the product name',
  })
  @IsOptional()
  @IsStringField()
  @MaxLengthField(100)
  q?: string

  @ApiPropertyOptional({ format: 'date-time', description: 'Created at or after' })
  @IsOptional()
  @IsISO8601()
  from?: string

  @ApiPropertyOptional({ format: 'date-time', description: 'Created before' })
  @IsOptional()
  @IsISO8601()
  to?: string
}

export class PayoutQueryDto extends OptionalOffsetPaginationDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUIDField() providerId?: string
}

export class OutstandingShareQueryDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUIDField() providerId?: string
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
