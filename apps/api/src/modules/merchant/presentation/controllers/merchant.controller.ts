import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import { BusinessQueryDto } from '@/modules/merchant/presentation/dtos/merchant-request.dto'
import {
  BusinessDto,
  BusinessListDto,
} from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-catalog')
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace')
export class MerchantController {
  constructor(private readonly merchants: MerchantService) {}

  @Get('businesses')
  @Public()
  @UseEnvelope()
  @ApiOperation({ summary: 'List active merchants' })
  @ApiResponse({ status: 200, type: BusinessListDto })
  async listBusinesses(@Query() query: BusinessQueryDto): Promise<BusinessListDto> {
    const listings = await this.merchants.listDirectory(query.q)
    return { object: 'list', data: listings.map((listing) => BusinessDto.fromListing(listing)) }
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
