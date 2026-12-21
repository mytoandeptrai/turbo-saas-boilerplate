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
import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import {
  AdminBusinessQueryDto,
  SetBusinessStatusDto,
} from '@/modules/merchant/presentation/dtos/merchant-request.dto'
import {
  BusinessDto,
  BusinessPageDto,
} from '@/modules/merchant/presentation/dtos/merchant-response.dto'
import { toOffsetList } from '@/shared-kernel/application/pagination'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('multiMerchant')
@Controller('marketplace/admin/businesses')
export class AdminMerchantController {
  constructor(private readonly merchants: MerchantService) {}

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List all merchants' })
  @ApiResponse({ status: 200, type: BusinessPageDto })
  async listBusinesses(@Query() query: AdminBusinessQueryDto): Promise<BusinessPageDto> {
    const page = await this.merchants.listAll(query)
    return toOffsetList(page, page, (listing) => BusinessDto.fromListing(listing))
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Approve, suspend or reinstate a merchant' })
  @ApiResponse({ status: 200, type: BusinessDto })
  async setBusinessStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetBusinessStatusDto,
  ): Promise<BusinessDto> {
    return BusinessDto.fromDomain(await this.merchants.setStatus(id, dto.status))
  }
}
