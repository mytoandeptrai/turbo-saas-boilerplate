import { ApiProperty } from '@nestjs/swagger'

import {
  ListResponseDto,
  OffsetListResponseDto,
} from '@/shared-kernel/infrastructure/dtos/list-response.dto'

const AMOUNT = { description: 'USDC amount in base units (6 decimals)', example: '50000' }

export class OrderLineDto {
  @ApiProperty() productId: string
  @ApiProperty() slug: string
  @ApiProperty() name: string
  @ApiProperty() quantity: number
  @ApiProperty(AMOUNT) unitPrice: string
}

export class OrderDto {
  @ApiProperty() id: string
  @ApiProperty() orderNo: string
  @ApiProperty() businessId: string
  @ApiProperty() businessName: string
  @ApiProperty() payer: string
  @ApiProperty() customerName: string
  @ApiProperty() customerEmail: string
  @ApiProperty() shippingAddress: string
  @ApiProperty({
    enum: ['init', 'payment_pending', 'paid_tobeshipped', 'shipped', 'completed', 'cancelled'],
  })
  status: string
  @ApiProperty({ type: () => OrderLineDto, isArray: true }) items: OrderLineDto[]
  @ApiProperty(AMOUNT) total: string
  @ApiProperty({ type: String, nullable: true }) txHash: string | null
  @ApiProperty() createdAt: Date
  @ApiProperty() updatedAt: Date
}

export class OrderListDto extends ListResponseDto<OrderDto> {
  @ApiProperty({ type: () => OrderDto, isArray: true })
  declare data: OrderDto[]
}

export class OrderPageDto extends OffsetListResponseDto<OrderDto> {
  @ApiProperty({ type: () => OrderDto, isArray: true })
  declare data: OrderDto[]
}
