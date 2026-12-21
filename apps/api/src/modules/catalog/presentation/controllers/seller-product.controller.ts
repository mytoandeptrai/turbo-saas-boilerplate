import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { ProductManagementService } from '@/modules/catalog/application/services/product-management.service'
import {
  CreateProductDto,
  ImportCsvDto,
  ManagedProductQueryDto,
  UpdateProductDto,
} from '@/modules/catalog/presentation/dtos/catalog-request.dto'
import {
  CsvImportResultDto,
  ManagedProductDto,
  ManagedProductListDto,
  SheetUploadResultDto,
} from '@/modules/catalog/presentation/dtos/catalog-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { ProductType } from '@/modules/catalog/domain/product-csv'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/seller')
export class SellerProductController {
  constructor(private readonly products: ProductManagementService) {}

  @Get('products')
  @UseEnvelope()
  @ApiOperation({ summary: 'List products of the connected business' })
  @ApiResponse({ status: 200, type: ManagedProductListDto })
  @ApiResponse({ status: 409, description: 'No Signet business is connected' })
  listConnectedProducts(
    @User() user: AuthUser,
    @Query() query: ManagedProductQueryDto,
  ): Promise<ManagedProductListDto> {
    return this.products.listOfConnected(user, query)
  }

  @Post('products/upload')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Replace the products of the connected business from a CSV file',
    description:
      'Valid rows become the whole catalog of the business; invalid rows are reported with ' +
      'their line number. When no row is valid the catalog is left untouched.',
  })
  @ApiResponse({ status: 200, type: SheetUploadResultDto })
  @ApiResponse({ status: 409, description: 'No Signet business is connected' })
  uploadSheet(@User() user: AuthUser, @Body() dto: ImportCsvDto): Promise<SheetUploadResultDto> {
    return this.products.replaceFromSheet(user, dto.csv)
  }

  @Get('businesses/:businessId/products')
  @UseEnvelope()
  @ApiOperation({ summary: 'List products of a business, including upstream config' })
  @ApiResponse({ status: 200, type: ManagedProductListDto })
  listProducts(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: ManagedProductQueryDto,
  ): Promise<ManagedProductListDto> {
    return this.products.listOfBusiness(user, businessId, query)
  }

  @RequiresFeature('multiMerchant')
  @Post('businesses/:businessId/products')
  @ApiOperation({ summary: 'Create a product' })
  @ApiResponse({ status: 201, type: ManagedProductDto })
  createProduct(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: CreateProductDto,
  ): Promise<ManagedProductDto> {
    return this.products.create(user, businessId, {
      ...dto,
      productType: dto.productType as ProductType,
    })
  }

  @RequiresFeature('multiMerchant')
  @Post('businesses/:businessId/products/import')
  @HttpCode(200)
  @ApiOperation({ summary: 'Bulk-create products from CSV' })
  @ApiResponse({ status: 200, type: CsvImportResultDto })
  importCsv(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: ImportCsvDto,
  ): Promise<CsvImportResultDto> {
    return this.products.importCsv(user, businessId, dto.csv)
  }

  @RequiresFeature('multiMerchant')
  @Patch('products/:productId')
  @ApiOperation({ summary: 'Update a product' })
  @ApiResponse({ status: 200, type: ManagedProductDto })
  updateProduct(
    @User() user: AuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ManagedProductDto> {
    return this.products.update(user, productId, dto)
  }

  @RequiresFeature('multiMerchant')
  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product' })
  @ApiResponse({ status: 204 })
  deleteProduct(
    @User() user: AuthUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<void> {
    return this.products.delete(user, productId)
  }
}
