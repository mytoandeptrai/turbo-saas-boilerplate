import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { FulfilmentService } from '@/modules/commerce/application/services/fulfilment.service'
import {
  AdvanceOrderDto,
  OrderQueryDto,
} from '@/modules/commerce/presentation/dtos/commerce-request.dto'
import { OrderDto, OrderPageDto } from '@/modules/commerce/presentation/dtos/commerce-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('ecommerce')
@Controller('marketplace/seller')
export class SellerOrderController {
  constructor(private readonly fulfilment: FulfilmentService) {}

  @Get('businesses/:businessId/orders')
  @UseEnvelope()
  @ApiOperation({ summary: 'List orders of a business' })
  @ApiResponse({ status: 200, type: OrderPageDto })
  listOrders(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: OrderQueryDto,
  ): Promise<OrderPageDto> {
    return this.fulfilment.listOrders(user, businessId, query)
  }

  @Patch('orders/:orderId/status')
  @ApiOperation({ summary: 'Mark an order shipped or completed' })
  @ApiResponse({ status: 200, type: OrderDto })
  @ApiResponse({ status: 409, description: 'Transition not allowed' })
  advanceOrder(
    @User() user: AuthUser,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: AdvanceOrderDto,
  ): Promise<OrderDto> {
    return this.fulfilment.advanceOrder(user, orderId, dto.status)
  }
}
