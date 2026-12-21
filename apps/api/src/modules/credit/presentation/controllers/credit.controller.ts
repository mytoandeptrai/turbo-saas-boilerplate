import { Body, Controller, Get, HttpCode, Post, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { CreditService } from '@/modules/credit/application/services/credit.service'
import { TopUpDto } from '@/modules/credit/presentation/dtos/credit-request.dto'
import {
  CreditAccountListDto,
  TopUpResultDto,
} from '@/modules/credit/presentation/dtos/credit-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-buyer')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('credits')
@Controller('marketplace/credits')
export class CreditController {
  constructor(private readonly credits: CreditService) {}

  @Post('top-up')
  @HttpCode(200)
  @ApiOperation({ summary: 'Buy a prepaid credit package' })
  @ApiResponse({ status: 200, type: TopUpResultDto })
  @ApiResponse({ status: 409, description: 'The price differs from expectedPrice' })
  topUp(@User() user: AuthUser, @Body() dto: TopUpDto): Promise<TopUpResultDto> {
    return this.credits.topUp(user, dto.slug, dto.expectedPrice)
  }

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List my credit balances per merchant' })
  @ApiResponse({ status: 200, type: CreditAccountListDto })
  async listCredits(@User() user: AuthUser): Promise<CreditAccountListDto> {
    return { object: 'list', data: await this.credits.listAccounts(user) }
  }
}
