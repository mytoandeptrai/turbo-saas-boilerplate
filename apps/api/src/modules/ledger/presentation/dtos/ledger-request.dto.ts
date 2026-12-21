import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsISO8601, IsOptional, Matches, ValidateIf } from 'class-validator'

import {
  IsInField,
  IsIntField,
  IsStringField,
  IsUUIDField,
  MatchesField,
  MaxField,
  MaxLengthField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'
import {
  OffsetPaginationDto,
  OptionalOffsetPaginationDto,
} from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

/** Calendar dates only: `new Date` cannot read ISO week or ordinal dates */
const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}/

export class TransactionQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ enum: ['settled', 'not_charged', 'failed'] })
  @IsOptional()
  @IsInField(['settled', 'not_charged', 'failed'])
  status?: string

  @ApiPropertyOptional({ enum: ['api_call', 'credit_call', 'credit_topup', 'order'] })
  @IsOptional()
  @IsInField(['api_call', 'credit_call', 'credit_topup', 'order'])
  kind?: string

  @ApiPropertyOptional({ description: 'Receiving wallet (SA) of the business' })
  @IsOptional()
  @MatchesField(/^0x[0-9a-fA-F]{40}$/)
  payTo?: string

  @ApiPropertyOptional({
    description: 'Matches the payer, the transaction hash or the product name',
  })
  @IsOptional()
  @IsStringField()
  @MaxLengthField(100)
  q?: string

  @ApiPropertyOptional({ format: 'date-time', description: 'Created at or after' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(CALENDAR_DATE)
  from?: string

  @ApiPropertyOptional({ format: 'date-time', description: 'Created before' })
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(CALENDAR_DATE)
  to?: string
}

export class UnknownIncomingQueryDto extends OffsetPaginationDto {
  @ApiPropertyOptional({ description: 'Receiving wallet (SA) of the business' })
  @IsOptional()
  @MatchesField(/^0x[0-9a-fA-F]{40}$/)
  payTo?: string
}

export class PayoutQueryDto extends OptionalOffsetPaginationDto {
  @ApiPropertyOptional({ format: 'uuid' }) @IsOptional() @IsUUIDField() providerId?: string
}

export class PayProviderDto {
  @ApiPropertyOptional({
    description: 'Amount the operator confirmed, in base units. A different owed amount is a 409.',
    example: '1250000',
  })
  // Not @IsOptional: that would let null through to the amount comparison
  @ValidateIf((_, value) => value !== undefined)
  @MatchesField(/^\d{1,30}$/)
  expectedAmount?: string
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
