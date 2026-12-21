import { Controller, Get, Param, Query, UseInterceptors } from '@nestjs/common'
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { CatalogService } from '@/modules/marketplace/application/services/catalog.service'
import {
  BusinessQueryDto,
  CatalogQueryDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-request.dto'
import {
  BusinessDto,
  BusinessListDto,
  CategoryListDto,
  ProductDto,
  ProductListDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-response.dto'
import { RevalidateInterceptor } from '@/modules/marketplace/presentation/revalidate.interceptor'
import { Public } from '@/shared-kernel/infrastructure/decorators/public.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'

@ApiTags('marketplace-catalog')
@Public()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  @UseEnvelope()
  @ApiOperation({ summary: 'Discover products (public)' })
  @ApiResponse({ status: 200, type: ProductListDto })
  listProducts(@Query() query: CatalogQueryDto): Promise<ProductListDto> {
    return this.catalog.listProducts(query)
  }

  @Get('products/:slug')
  @ApiOperation({ summary: 'Get a product by its public id' })
  @ApiResponse({ status: 200, type: ProductDto })
  @ApiResponse({ status: 404, description: 'Product not found' })
  getProduct(@Param('slug') slug: string): Promise<ProductDto> {
    return this.catalog.getProduct(slug)
  }

  @Get('categories')
  @UseEnvelope()
  @ApiOperation({ summary: 'List product categories with counts' })
  @ApiResponse({ status: 200, type: CategoryListDto })
  async listCategories(): Promise<CategoryListDto> {
    return { object: 'list', data: await this.catalog.listCategories() }
  }

  @Get('businesses')
  @UseEnvelope()
  @ApiOperation({ summary: 'List active merchants' })
  @ApiResponse({ status: 200, type: BusinessListDto })
  async listBusinesses(@Query() query: BusinessQueryDto): Promise<BusinessListDto> {
    return { object: 'list', data: await this.catalog.listBusinesses(query.q) }
  }

  @Get('businesses/:slug')
  @ApiOperation({ summary: 'Get a merchant storefront' })
  @ApiResponse({ status: 200, type: BusinessDto })
  @ApiResponse({ status: 404, description: 'Business not found' })
  getBusiness(@Param('slug') slug: string): Promise<BusinessDto> {
    return this.catalog.getBusiness(slug)
  }
}
