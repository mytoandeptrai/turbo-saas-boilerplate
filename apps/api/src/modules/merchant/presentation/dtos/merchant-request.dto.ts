import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsOptional } from 'class-validator'

import {
  IsInField,
  IsNotEmptyField,
  IsStringField,
  MaxLengthField,
} from '@/shared-kernel/infrastructure/decorators/validators'
import { OptionalOffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

export class BusinessQueryDto extends OptionalOffsetPaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(100) q?: string
}

export class AdminBusinessQueryDto extends OptionalOffsetPaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(100) q?: string

  @ApiPropertyOptional({ enum: ['pending', 'active', 'suspended'] })
  @IsOptional()
  @IsInField(['pending', 'active', 'suspended'])
  status?: string
}

export class RegisterBusinessDto {
  @ApiProperty({ example: 'Saigon Coffee Roasters' })
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(80)
  name: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
}

export class UpdateBusinessDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(80)
  name?: string

  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(500) description?: string
  @ApiPropertyOptional() @IsOptional() @IsStringField() @MaxLengthField(60) category?: string
}

export class AddSmartAccountDto {
  @ApiProperty({ enum: ['base-sepolia', 'base'] })
  @IsInField(['base-sepolia', 'base'])
  network: string
}

export class SetBusinessStatusDto {
  @ApiProperty({ enum: ['active', 'suspended'] })
  @IsInField(['active', 'suspended'])
  status: 'active' | 'suspended'
}

export class ConnectSignetDto {
  @ApiProperty({ example: 'sk_test_signet_data_0001', description: 'Signet API key of a business' })
  @IsStringField()
  @IsNotEmptyField()
  @MaxLengthField(200)
  apiKey: string
}
