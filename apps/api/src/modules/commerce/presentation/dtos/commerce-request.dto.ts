import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, ArrayMinSize, IsArray, IsOptional, ValidateNested } from 'class-validator'

import { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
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
import { OptionalOffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

const SLUG = /^[a-z0-9][a-z0-9-]{1,62}$/

const ORDER_STATUSES = Object.values(PurchaseOrderStatus)

export class OrderQueryDto extends OptionalOffsetPaginationDto {
  @ApiPropertyOptional({ enum: ORDER_STATUSES })
  @IsOptional()
  @IsInField(ORDER_STATUSES)
  status?: string
}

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
