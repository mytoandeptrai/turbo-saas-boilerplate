import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { AdminService } from '@/modules/marketplace/application/services/admin.service'
import { ReportService } from '@/modules/marketplace/application/services/report.service'
import {
  AdminBusinessQueryDto,
  CreateDatasetDto,
  CreateProviderDto,
  ManagedProductQueryDto,
  ReportQueryDto,
  SetBusinessStatusDto,
  SetDatasetRightsDto,
  SetProductStatusDto,
  TransactionQueryDto,
  UpdateProviderDto,
  UpdateSettingsDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-request.dto'
import {
  BusinessDto,
  BusinessListDto,
  DatasetDto,
  DatasetListDto,
  ManagedProductDto,
  ManagedProductListDto,
  OutstandingShareListDto,
  PayoutDto,
  PayoutListDto,
  PlatformReportDto,
  ProviderDto,
  ProviderListDto,
  SettingsDto,
  TransactionListDto,
} from '@/modules/marketplace/presentation/dtos/marketplace-response.dto'
import { RevalidateInterceptor } from '@/modules/marketplace/presentation/revalidate.interceptor'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'

@ApiTags('marketplace-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly reports: ReportService,
  ) {}

  @Get('businesses')
  @UseEnvelope()
  @ApiOperation({ summary: 'List all merchants' })
  @ApiResponse({ status: 200, type: BusinessListDto })
  async listBusinesses(@Query() query: AdminBusinessQueryDto): Promise<BusinessListDto> {
    return { object: 'list', data: await this.admin.listBusinesses(query.status) }
  }

  @Patch('businesses/:id/status')
  @ApiOperation({ summary: 'Approve, suspend or reinstate a merchant' })
  @ApiResponse({ status: 200, type: BusinessDto })
  setBusinessStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetBusinessStatusDto,
  ): Promise<BusinessDto> {
    return this.admin.setBusinessStatus(id, dto.status)
  }

  @Get('products')
  @UseEnvelope()
  @ApiOperation({ summary: 'List all products' })
  @ApiResponse({ status: 200, type: ManagedProductListDto })
  listProducts(@Query() query: ManagedProductQueryDto): Promise<ManagedProductListDto> {
    return this.admin.listProducts(query)
  }

  @Patch('products/:id/status')
  @ApiOperation({ summary: 'Hide or restore a product' })
  @ApiResponse({ status: 200, type: ManagedProductDto })
  setProductStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetProductStatusDto,
  ): Promise<ManagedProductDto> {
    return this.admin.setProductStatus(id, dto.status)
  }

  @Get('providers')
  @UseEnvelope()
  @ApiOperation({ summary: 'List data providers' })
  @ApiResponse({ status: 200, type: ProviderListDto })
  async listProviders(): Promise<ProviderListDto> {
    return { object: 'list', data: await this.admin.listProviders() }
  }

  @Post('providers')
  @ApiOperation({ summary: 'Onboard a data provider' })
  @ApiResponse({ status: 201, type: ProviderDto })
  createProvider(@Body() dto: CreateProviderDto): Promise<ProviderDto> {
    return this.admin.createProvider(dto)
  }

  @Patch('providers/:id')
  @ApiOperation({ summary: 'Update a provider contract or status' })
  @ApiResponse({ status: 200, type: ProviderDto })
  updateProvider(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProviderDto,
  ): Promise<ProviderDto> {
    return this.admin.updateProvider(id, dto)
  }

  @Get('datasets')
  @UseEnvelope()
  @ApiOperation({ summary: 'List purchased datasets' })
  @ApiResponse({ status: 200, type: DatasetListDto })
  async listDatasets(): Promise<DatasetListDto> {
    return { object: 'list', data: await this.admin.listDatasets() }
  }

  @Post('datasets')
  @ApiOperation({ summary: 'Register a purchased dataset' })
  @ApiResponse({ status: 201, type: DatasetDto })
  createDataset(@Body() dto: CreateDatasetDto): Promise<DatasetDto> {
    return this.admin.createDataset(dto)
  }

  @Patch('datasets/:id/rights')
  @ApiOperation({ summary: 'Approve or reject redistribution rights' })
  @ApiResponse({ status: 200, type: DatasetDto })
  setDatasetRights(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetDatasetRightsDto,
  ): Promise<DatasetDto> {
    return this.admin.setDatasetRights(id, dto.rightsStatus)
  }

  @Get('settings')
  @ApiOperation({ summary: 'Get fee settings' })
  @ApiResponse({ status: 200, type: SettingsDto })
  getSettings(): Promise<SettingsDto> {
    return this.admin.getSettings()
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update fee settings' })
  @ApiResponse({ status: 200, type: SettingsDto })
  updateSettings(@Body() dto: UpdateSettingsDto): Promise<SettingsDto> {
    return this.admin.updateSettings(dto)
  }

  @Get('transactions')
  @UseEnvelope()
  @ApiOperation({ summary: 'List transactions across the marketplace' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(@Query() query: TransactionQueryDto): Promise<TransactionListDto> {
    return this.admin.listTransactions(query)
  }

  @Get('report')
  @ApiOperation({ summary: 'GMV, revenue, costs, fees and margin' })
  @ApiResponse({ status: 200, type: PlatformReportDto })
  report(@Query() query: ReportQueryDto): Promise<PlatformReportDto> {
    return this.reports.platformReport(query.days ?? 30)
  }

  @Get('reconciliation')
  @UseEnvelope()
  @ApiOperation({ summary: 'Provider shares that are owed and unpaid' })
  @ApiResponse({ status: 200, type: OutstandingShareListDto })
  async listOutstanding(): Promise<OutstandingShareListDto> {
    return { object: 'list', data: await this.admin.listOutstanding() }
  }

  @Get('payouts')
  @UseEnvelope()
  @ApiOperation({ summary: 'List provider payouts' })
  @ApiResponse({ status: 200, type: PayoutListDto })
  async listPayouts(): Promise<PayoutListDto> {
    return { object: 'list', data: await this.admin.listPayouts() }
  }

  @Post('providers/:id/payouts')
  @ApiOperation({ summary: 'Pay a provider everything that is owed' })
  @ApiResponse({ status: 201, type: PayoutDto })
  @ApiResponse({ status: 409, description: 'Nothing is owed' })
  payProvider(@Param('id', ParseUUIDPipe) id: string): Promise<PayoutDto> {
    return this.admin.payProvider(id)
  }
}
