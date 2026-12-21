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

import { SellerService } from '@/modules/marketplace/application/services/seller.service'
import { User } from '@/modules/marketplace/presentation/current-user.decorator'
import {
  AddSmartAccountDto,
  AdvanceOrderDto,
  CreateProductDto,
  ImportCsvDto,
  ManagedProductQueryDto,
  RegisterBusinessDto,
  ReportQueryDto,
  UpdateBusinessDto,
  UpdateProductDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-request.dto'
import {
  BusinessDto,
  BusinessListDto,
  CsvImportResultDto,
  ManagedProductDto,
  ManagedProductListDto,
  OrderDto,
  OrderListDto,
  ProviderListDto,
  SellerSummaryDto,
  TransactionListDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-response.dto'
import { RevalidateInterceptor } from '@/modules/marketplace/presentation/revalidate.interceptor'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'

import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'
import type { ProductType } from '@/modules/marketplace/domain/product-csv'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/seller')
export class SellerController {
  constructor(private readonly seller: SellerService) {}

  @Get('businesses')
  @UseEnvelope()
  @ApiOperation({ summary: 'List the businesses I own' })
  @ApiResponse({ status: 200, type: BusinessListDto })
  async listBusinesses(@User() user: CurrentUser): Promise<BusinessListDto> {
    return { object: 'list', data: await this.seller.listBusinesses(user) }
  }

  @Post('businesses')
  @ApiOperation({ summary: 'Register a business (pending admin approval)' })
  @ApiResponse({ status: 201, type: BusinessDto })
  registerBusiness(
    @User() user: CurrentUser,
    @Body() dto: RegisterBusinessDto,
  ): Promise<BusinessDto> {
    return this.seller.registerBusiness(user, dto)
  }

  @Patch('businesses/:businessId')
  @ApiOperation({ summary: 'Update a business profile' })
  @ApiResponse({ status: 200, type: BusinessDto })
  updateBusiness(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: UpdateBusinessDto,
  ): Promise<BusinessDto> {
    return this.seller.updateBusiness(user, businessId, dto)
  }

  @Post('businesses/:businessId/smart-accounts')
  @ApiOperation({ summary: 'Register a smart account on another network' })
  @ApiResponse({ status: 201, type: BusinessDto })
  addSmartAccount(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: AddSmartAccountDto,
  ): Promise<BusinessDto> {
    return this.seller.addSmartAccount(user, businessId, dto.network)
  }

  @Get('businesses/:businessId/providers')
  @UseEnvelope()
  @ApiOperation({ summary: 'Providers available for model B / C products' })
  @ApiResponse({ status: 200, type: ProviderListDto })
  async listProviders(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<ProviderListDto> {
    return { object: 'list', data: await this.seller.listProviders(user, businessId) }
  }

  @Get('businesses/:businessId/products')
  @UseEnvelope()
  @ApiOperation({ summary: 'List products of a business, including upstream config' })
  @ApiResponse({ status: 200, type: ManagedProductListDto })
  listProducts(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: ManagedProductQueryDto,
  ): Promise<ManagedProductListDto> {
    return this.seller.listProducts(user, businessId, query)
  }

  @Post('businesses/:businessId/products')
  @ApiOperation({ summary: 'Create a product' })
  @ApiResponse({ status: 201, type: ManagedProductDto })
  createProduct(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: CreateProductDto,
  ): Promise<ManagedProductDto> {
    return this.seller.createProduct(user, businessId, {
      ...dto,
      productType: dto.productType as ProductType,
    })
  }

  @Post('businesses/:businessId/products/import')
  @HttpCode(200)
  @ApiOperation({ summary: 'Bulk-create products from CSV' })
  @ApiResponse({ status: 200, type: CsvImportResultDto })
  importCsv(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Body() dto: ImportCsvDto,
  ): Promise<CsvImportResultDto> {
    return this.seller.importCsv(user, businessId, dto.csv)
  }

  @Patch('products/:productId')
  @ApiOperation({ summary: 'Update a product' })
  @ApiResponse({ status: 200, type: ManagedProductDto })
  updateProduct(
    @User() user: CurrentUser,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ManagedProductDto> {
    return this.seller.updateProduct(user, productId, dto)
  }

  @Delete('products/:productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a product' })
  @ApiResponse({ status: 204 })
  deleteProduct(
    @User() user: CurrentUser,
    @Param('productId', ParseUUIDPipe) productId: string,
  ): Promise<void> {
    return this.seller.deleteProduct(user, productId)
  }

  @Get('businesses/:businessId/orders')
  @UseEnvelope()
  @ApiOperation({ summary: 'List orders of a business' })
  @ApiResponse({ status: 200, type: OrderListDto })
  async listOrders(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<OrderListDto> {
    return { object: 'list', data: await this.seller.listOrders(user, businessId) }
  }

  @Patch('orders/:orderId/status')
  @ApiOperation({ summary: 'Mark an order shipped or completed' })
  @ApiResponse({ status: 200, type: OrderDto })
  @ApiResponse({ status: 409, description: 'Transition not allowed' })
  advanceOrder(
    @User() user: CurrentUser,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: AdvanceOrderDto,
  ): Promise<OrderDto> {
    return this.seller.advanceOrder(user, orderId, dto.status)
  }

  @Get('businesses/:businessId/transactions')
  @UseEnvelope()
  @ApiOperation({ summary: 'List transactions of a business' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: OffsetPaginationDto,
  ): Promise<TransactionListDto> {
    return this.seller.listTransactions(user, businessId, query.page, query.pageSize)
  }

  @Get('businesses/:businessId/summary')
  @ApiOperation({ summary: 'Revenue summary of a business' })
  @ApiResponse({ status: 200, type: SellerSummaryDto })
  summary(
    @User() user: CurrentUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: ReportQueryDto,
  ): Promise<SellerSummaryDto> {
    return this.seller.summary(user, businessId, query.days)
  }
}
