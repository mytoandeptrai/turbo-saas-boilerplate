import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { CatalogService } from '@/modules/catalog/application/services/catalog.service'
import {
  ActivityQueryDto,
  CatalogQueryDto,
} from '@/modules/catalog/presentation/dtos/catalog-request.dto'
import {
  ActivityListDto,
  CatalogProductDto,
  CatalogProductListDto,
  CategoryListDto,
  MarketStatsDto,
} from '@/modules/catalog/presentation/dtos/catalog-response.dto'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-catalog')
@Public()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  @UseEnvelope()
  @ApiOperation({ summary: 'Discover products (public)' })
  @ApiResponse({ status: 200, type: CatalogProductListDto })
  listProducts(@Query() query: CatalogQueryDto): Promise<CatalogProductListDto> {
    return this.catalog.listProducts(query)
  }

  @Get('products/:slug')
  @ApiOperation({ summary: 'Get a product by its public id' })
  @ApiResponse({ status: 200, type: CatalogProductDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  getProduct(@Param('slug') slug: string): Promise<CatalogProductDto> {
    return this.catalog.getProduct(slug)
  }

  @Get('stats')
  @ApiOperation({ summary: 'Marketplace activity over the last 30 days' })
  @ApiResponse({ status: 200, type: MarketStatsDto })
  getStats(): Promise<MarketStatsDto> {
    return this.catalog.getStats()
  }

  @Get('activity')
  @UseEnvelope()
  @ApiOperation({ summary: 'Latest settled data calls (public)' })
  @ApiResponse({ status: 200, type: ActivityListDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  async listActivity(@Query() query: ActivityQueryDto): Promise<ActivityListDto> {
    return { object: 'list', data: await this.catalog.listActivity(query) }
  }

  @Get('categories')
  @UseEnvelope()
  @ApiOperation({ summary: 'List product categories with counts' })
  @ApiResponse({ status: 200, type: CategoryListDto })
  async listCategories(): Promise<CategoryListDto> {
    return { object: 'list', data: await this.catalog.listCategories() }
  }
}
