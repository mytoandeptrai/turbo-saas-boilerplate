import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Res } from '@nestjs/common'
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { walletFor } from '@/modules/marketplace/application/services/access.service'
import { GatewayService } from '@/modules/marketplace/application/services/gateway.service'
import { User } from '@/modules/marketplace/presentation/current-user.decorator'
import { SignPaymentDto } from '@/modules/marketplace/presentation/dtos/marketplace-request.dto'
import {
  PaymentRequiredDto,
  SignResultDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'

import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'
import type { Response } from 'express'

@ApiTags('marketplace-gateway')
@Controller('marketplace')
export class GatewayController {
  constructor(private readonly gateway: GatewayService) {}

  @Get('gateway/:slug')
  @Public()
  @ApiOperation({
    summary: 'Call a paid data API (x402)',
    description:
      'Without X-PAYMENT the gateway answers 402 with the accepted payment requirements. ' +
      'With a valid X-PAYMENT the data is delivered first and the payment settled after.',
  })
  @ApiHeader({ name: 'X-PAYMENT', required: false, description: 'Base64 signed payment' })
  @ApiHeader({ name: 'Idempotency-Key', required: false })
  @ApiResponse({ status: 200, description: 'Data payload; receipt in X-PAYMENT-RESPONSE' })
  @ApiResponse({ status: 402, type: PaymentRequiredDto })
  @ApiResponse({ status: 409, description: 'Payment authorization already used' })
  @ApiResponse({ status: 502, description: 'Upstream failed; payment not settled' })
  async call(
    @Param('slug') slug: string,
    @Query() query: Record<string, string>,
    @Headers('x-payment') paymentHeader: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<unknown> {
    const parameters = Object.fromEntries(
      Object.entries(query).filter(([, value]) => typeof value === 'string'),
    )
    const result = await this.gateway.call({
      slug,
      paymentHeader,
      idempotencyKey,
      query: parameters,
    })
    response.setHeader('Cache-Control', 'no-store')

    if (result.kind === 'payment_required') {
      response.status(402)
      return result.body
    }
    response.setHeader(
      'X-PAYMENT-RESPONSE',
      Buffer.from(JSON.stringify(result.receipt)).toString('base64'),
    )
    response.setHeader('X-Cache', result.receipt.cache)
    if (result.receipt.replayed) response.setHeader('Idempotent-Replayed', 'true')
    return result.data
  }

  @Post('agent/sign')
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Sign a payment with the sandbox agent wallet',
    description: 'Stands in for the Signet session key of the signed-in user.',
  })
  @ApiResponse({ status: 200, type: SignResultDto })
  sign(@User() user: CurrentUser, @Body() dto: SignPaymentDto): Promise<SignResultDto> {
    return this.gateway.sign({ slug: dto.slug, scheme: dto.scheme, payer: walletFor(user.id) })
  }
}
