import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional } from 'class-validator'

import {
  IsInField,
  IsIntField,
  IsNotEmptyField,
  IsStringField,
  MatchesField,
  MaxField,
  MaxLengthField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'

const USDC = /^\d+(\.\d{1,6})?$/
const ADDRESS = /^0x[0-9a-fA-F]{40}$/

export class CreateProviderDto {
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(120) name: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(200) contractRef?: string

  @ApiProperty({ example: 9000, description: 'Provider share in basis points' })
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps: number

  @ApiPropertyOptional() @IsOptional() @MatchesField(ADDRESS) payoutAddress?: string
}

export class UpdateProviderDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(200) contractRef?: string
  @ApiPropertyOptional()
  @IsOptional()
  @IsIntField()
  @MinField(0)
  @MaxField(10_000)
  shareBps?: number
  @ApiPropertyOptional() @IsOptional() @MatchesField(ADDRESS) payoutAddress?: string

  @ApiPropertyOptional({ enum: ['active', 'suspended'] })
  @IsOptional()
  @IsInField(['active', 'suspended'])
  status?: 'active' | 'suspended'
}

export class CreateDatasetDto {
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(60) providerId: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(160) name: string
  @ApiProperty({ example: '1000' }) @MatchesField(USDC) acquisitionCost: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) rights?: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(300) storageRef: string
}

export class SetDatasetRightsDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsInField(['approved', 'rejected'])
  rightsStatus: 'approved' | 'rejected'
}
