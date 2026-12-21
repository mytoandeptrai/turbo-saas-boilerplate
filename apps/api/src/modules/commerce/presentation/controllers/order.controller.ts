import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { CheckoutService } from '@/modules/commerce/application/services/checkout.service'
import {
  CheckoutDto,
  OrderQueryDto,
} from '@/modules/commerce/presentation/dtos/commerce-request.dto'
import {
  OrderDto,
  OrderListDto,
  OrderPageDto,
} from '@/modules/commerce/presentation/dtos/commerce-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-buyer')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('ecommerce')
@Controller('marketplace/orders')
export class PurchaseOrderController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post()
  @UseEnvelope()
  @ApiOperation({ summary: 'Check out a cart; creates one order per merchant' })
  @ApiResponse({ status: 201, type: OrderListDto })
  async checkout(@User() user: AuthUser, @Body() dto: CheckoutDto): Promise<OrderListDto> {
    return { object: 'list', data: await this.checkoutService.checkout(user, dto) }
  }

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List my orders' })
  @ApiResponse({ status: 200, type: OrderPageDto })
  listOrders(@User() user: AuthUser, @Query() query: OrderQueryDto): Promise<OrderPageDto> {
    return this.checkoutService.listOrders(user, query)
  }

  @Post(':id/pay')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pay an order' })
  @ApiResponse({ status: 200, type: OrderDto })
  @ApiResponse({ status: 409, description: 'Order not payable or out of stock' })
  payOrder(@User() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderDto> {
    return this.checkoutService.payOrder(user, id)
  }

  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel an unpaid order' })
  @ApiResponse({ status: 200, type: OrderDto })
  cancelOrder(@User() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderDto> {
    return this.checkoutService.cancelOrder(user, id)
  }
}
