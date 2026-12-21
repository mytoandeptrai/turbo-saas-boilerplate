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

import { CommerceService } from '@/modules/marketplace/application/services/commerce.service'
import { User } from '@/modules/marketplace/presentation/current-user.decorator'
import {
  CheckoutDto,
  TopUpDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-request.dto'
import {
  CreditAccountListDto,
  MeDto,
  OrderDto,
  OrderListDto,
  TopUpResultDto,
  TransactionListDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-response.dto'
import { RevalidateInterceptor } from '@/modules/marketplace/presentation/revalidate.interceptor'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'

@ApiTags('marketplace-buyer')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace')
export class BuyerController {
  constructor(private readonly commerce: CommerceService) {}

  @Get('me')
  @ApiOperation({ summary: 'Marketplace profile: wallet, role and owned businesses' })
  @ApiResponse({ status: 200, type: MeDto })
  me(@User() user: CurrentUser): Promise<MeDto> {
    return this.commerce.me(user)
  }

  @Post('orders')
  @UseEnvelope()
  @ApiOperation({ summary: 'Check out a cart; creates one order per merchant' })
  @ApiResponse({ status: 201, type: OrderListDto })
  async checkout(@User() user: CurrentUser, @Body() dto: CheckoutDto): Promise<OrderListDto> {
    return { object: 'list', data: await this.commerce.checkout(user, dto) }
  }

  @Get('orders')
  @UseEnvelope()
  @ApiOperation({ summary: 'List my orders' })
  @ApiResponse({ status: 200, type: OrderListDto })
  async listOrders(@User() user: CurrentUser): Promise<OrderListDto> {
    return { object: 'list', data: await this.commerce.listOrders(user) }
  }

  @Post('orders/:id/pay')
  @HttpCode(200)
  @ApiOperation({ summary: 'Pay an order' })
  @ApiResponse({ status: 200, type: OrderDto })
  @ApiResponse({ status: 409, description: 'Order not payable or out of stock' })
  payOrder(@User() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string): Promise<OrderDto> {
    return this.commerce.payOrder(user, id)
  }

  @Post('orders/:id/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel an unpaid order' })
  @ApiResponse({ status: 200, type: OrderDto })
  cancelOrder(
    @User() user: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<OrderDto> {
    return this.commerce.cancelOrder(user, id)
  }

  @Post('credits/top-up')
  @HttpCode(200)
  @ApiOperation({ summary: 'Buy a prepaid credit package' })
  @ApiResponse({ status: 200, type: TopUpResultDto })
  topUp(@User() user: CurrentUser, @Body() dto: TopUpDto): Promise<TopUpResultDto> {
    return this.commerce.topUp(user, dto.slug)
  }

  @Get('credits')
  @UseEnvelope()
  @ApiOperation({ summary: 'List my credit balances per merchant' })
  @ApiResponse({ status: 200, type: CreditAccountListDto })
  async listCredits(@User() user: CurrentUser): Promise<CreditAccountListDto> {
    return { object: 'list', data: await this.commerce.listCredits(user) }
  }

  @Get('transactions')
  @UseEnvelope()
  @ApiOperation({ summary: 'List my payments' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(
    @User() user: CurrentUser,
    @Query() query: OffsetPaginationDto,
  ): Promise<TransactionListDto> {
    return this.commerce.listTransactions(user, query.page, query.pageSize)
  }
}
