import { Controller, Get, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import { BusinessDto, MeDto } from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-buyer')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/me')
export class ProfileController {
  constructor(private readonly merchants: MerchantService) {}

  @Get()
  @ApiOperation({ summary: 'Marketplace profile: wallet, role and owned businesses' })
  @ApiResponse({ status: 200, type: MeDto })
  async me(@User() user: AuthUser): Promise<MeDto> {
    const profile = await this.merchants.me(user)
    return {
      ...profile,
      businesses: profile.businesses.map((listing) => BusinessDto.fromListing(listing)),
    }
  }
}
