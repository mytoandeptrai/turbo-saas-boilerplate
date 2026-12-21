import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import { BusinessQueryDto } from '@/modules/merchant/presentation/dtos/merchant-request.dto'
import {
  BusinessDto,
  BusinessPageDto,
} from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { toOffsetList } from '@/shared-kernel/application/pagination'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-catalog')
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('multiMerchant')
@Controller('marketplace')
export class MerchantController {
  constructor(private readonly merchants: MerchantService) {}

  @Get('businesses')
  @Public()
  @UseEnvelope()
  @ApiOperation({ summary: 'List active merchants' })
  @ApiResponse({ status: 200, type: BusinessPageDto })
  async listBusinesses(@Query() query: BusinessQueryDto): Promise<BusinessPageDto> {
    const page = await this.merchants.listDirectory(query)
    return toOffsetList(page, page, (listing) => BusinessDto.fromListing(listing))
  }

  @Get('businesses/:slug')
  @Public()
  @ApiOperation({ summary: 'Get a merchant storefront' })
  @ApiResponse({ status: 200, type: BusinessDto })
  @ApiResponse({ status: 404, description: 'Business not found' })
  async getBusiness(@Param('slug') slug: string): Promise<BusinessDto> {
    return BusinessDto.fromListing(await this.merchants.getStorefront(slug))
  }
}
