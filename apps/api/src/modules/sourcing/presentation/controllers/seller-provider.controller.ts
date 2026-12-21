import { Controller, Get, Param, ParseUUIDPipe, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { SourcingService } from '@/modules/sourcing/application/services/sourcing.service'
import { ProviderListDto } from '@/modules/sourcing/presentation/dtos/sourcing-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('sourcing')
@Controller('marketplace/seller/businesses/:businessId/providers')
export class SellerProviderController {
  constructor(private readonly sourcing: SourcingService) {}

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'Providers available for model B / C products' })
  @ApiResponse({ status: 200, type: ProviderListDto })
  async listProviders(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<ProviderListDto> {
    return { object: 'list', data: await this.sourcing.listAvailableTo(user, businessId) }
  }
}
