import { ApiProperty } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator'

import {
  IsEmailField,
  IsInField,
  IsIntField,
  IsNotEmptyField,
  IsStringField,
  MatchesField,
  MaxField,
  MaxLengthField,
  MinField,
} from '@/shared-kernel/infrastructure/decorators/validators'

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/

export class AdvanceOrderDto {
  @ApiProperty({ enum: ['shipped', 'completed'] })
  @IsInField(['shipped', 'completed'])
  status: 'shipped' | 'completed'
}

export class CheckoutItemDto {
  @ApiProperty() @MatchesField(SLUG) slug: string
  @ApiProperty() @IsIntField() @MinField(1) @MaxField(999) quantity: number
}

export class CheckoutDto {
  @ApiProperty({ type: () => CheckoutItemDto, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items: CheckoutItemDto[]

  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(120) customerName: string
  @ApiProperty() @IsEmailField() customerEmail: string
  @ApiProperty() @IsStringField() @IsNotEmptyField() @MaxLengthField(500) shippingAddress: string
}
