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
import { ProductManagementService } from '@/modules/catalog/application/services/product-management.service'
import {
  ManagedProductQueryDto,
  SetProductStatusDto,
} from '@/modules/catalog/presentation/dtos/catalog-request.dto'
import {
  ManagedProductDto,
  ManagedProductListDto,
} from '@/modules/catalog/presentation/dtos/catalog-response.dto'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('multiMerchant')
@Controller('marketplace/admin/products')
export class AdminProductController {
  constructor(private readonly products: ProductManagementService) {}

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List all products' })
  @ApiResponse({ status: 200, type: ManagedProductListDto })
  listProducts(@Query() query: ManagedProductQueryDto): Promise<ManagedProductListDto> {
    return this.products.listAll(query)
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Hide or restore a product' })
  @ApiResponse({ status: 200, type: ManagedProductDto })
  setProductStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetProductStatusDto,
  ): Promise<ManagedProductDto> {
    return this.products.moderate(id, dto.status)
  }
}
