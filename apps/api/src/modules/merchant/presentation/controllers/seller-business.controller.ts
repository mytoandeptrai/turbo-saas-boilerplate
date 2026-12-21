import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import {
  AddSmartAccountDto,
  RegisterBusinessDto,
  UpdateBusinessDto,
} from '@/modules/merchant/presentation/dtos/merchant-request.dto'
import {
  BusinessDto,
  BusinessListDto,
} from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/seller/businesses')
export class SellerBusinessController {
  constructor(private readonly merchants: MerchantService) {}

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List the businesses I own' })
  @ApiResponse({ status: 200, type: BusinessListDto })
  async listBusinesses(@User() user: AuthUser): Promise<BusinessListDto> {
    const listings = await this.merchants.listOwned(user)
    return { object: 'list', data: listings.map((listing) => BusinessDto.fromListing(listing)) }
  }

  @RequiresFeature('multiMerchant')
  @Post()
  @ApiOperation({ summary: 'Register a business (pending admin approval)' })
  @ApiResponse({ status: 201, type: BusinessDto })
  async registerBusiness(
    @User() user: AuthUser,
    @Body() dto: RegisterBusinessDto,
  ): Promise<BusinessDto> {
    return BusinessDto.fromDomain(await this.merchants.register(user, dto))
  }

  @Patch(':businessId')
  @ApiOperation({ summary: 'Update a business profile' })
  @ApiResponse({ status: 200, type: BusinessDto })
  async updateBusiness(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: UpdateBusinessDto,
  ): Promise<BusinessDto> {
    return BusinessDto.fromDomain(await this.merchants.updateProfile(user, businessId, dto))
  }

  @RequiresFeature('multiMerchant')
  @Post(':businessId/smart-accounts')
  @ApiOperation({ summary: 'Register a smart account on another network' })
  @ApiResponse({ status: 201, type: BusinessDto })
  async addSmartAccount(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: AddSmartAccountDto,
  ): Promise<BusinessDto> {
    return BusinessDto.fromDomain(
      await this.merchants.addSmartAccount(user, businessId, dto.network),
    )
  }
}
