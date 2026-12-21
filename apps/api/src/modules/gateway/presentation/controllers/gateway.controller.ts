import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Res } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger'

import { GatewayService } from '@/modules/gateway/application/services/gateway.service'
import { X402Service } from '@/modules/gateway/application/services/x402.service'
import { SignPaymentDto } from '@/modules/gateway/presentation/dtos/gateway-request.dto'
import {
  PaymentRequiredDto,
  SignResultDto,
} from '@/modules/gateway/presentation/dtos/gateway-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'
import type { Response } from 'express'

@ApiTags('agent')
@Controller()
export class GatewayController {
  constructor(
    private readonly gateway: GatewayService,
    private readonly x402: X402Service,
  ) {}

  @Get(['x402/:productId', 'x402/:productId/:value'])
  @Public()
  @ApiOperation({
    summary: 'Call a paid data API (x402)',
    description:
      'Without X-PAYMENT the gateway answers 402 with the price, the receiving wallet, the ' +
      'network and the token. With a valid X-PAYMENT the upstream is called first and the ' +
      'payment is settled only when it answered. A dynamic product takes one more path ' +
      'segment: the value.',
  })
  @ApiParam({ name: 'productId' })
  @ApiParam({ name: 'value', required: false, description: 'Value of a dynamic product' })
  @ApiHeader({ name: 'X-PAYMENT', required: false, description: 'Base64 signed payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiResponse({ status: 200, description: 'Data payload; receipt in X-PAYMENT-RESPONSE' })
  @ApiResponse({ status: 402, type: PaymentRequiredDto })
  @ApiResponse({ status: 409, description: 'Idempotency key used for another payment' })
  @ApiResponse({ status: 503, description: 'Upstream failed or timed out; payment not settled' })
  async call(
    @Param('productId') productId: string,
    @Param('value') value: string | undefined,
    @Query() query: Record<string, string>,
    @Headers('x-payment') paymentHeader: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const parameters = Object.fromEntries(
      Object.entries(query).filter(([, item]) => typeof item === 'string'),
    )
    const result = await this.gateway.call({
      slug: productId,
      value,
      paymentHeader,
      idempotencyKey,
      query: parameters,
    })
    response.setHeader('Cache-Control', 'no-store')

    if (result.kind === 'payment_required') {
      response.status(402)
      return result.body
    }
    response.setHeader('X-PAYMENT-RESPONSE', this.x402.encodeReceipt(result.receipt))
    response.setHeader('X-Cache', result.receipt.cache)
    if (result.receipt.replayed) response.setHeader('Idempotent-Replayed', 'true')
    // A bare string or null would otherwise leave as text or as an empty body
    if (typeof result.data !== 'object' || result.data === null) {
      response.type('application/json')
      return JSON.stringify(result.data ?? null)
    }
    return result.data
  }

  @Post('marketplace/agent/sign')
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Sign a payment with the sandbox agent wallet',
    description: 'Stands in for the Signet session key of the signed-in user.',
  })
  @ApiResponse({ status: 200, type: SignResultDto })
  sign(@User() user: AuthUser, @Body() dto: SignPaymentDto): Promise<SignResultDto> {
    return this.gateway.signFor(user, dto.slug, dto.scheme, dto.simulate)
  }
}
