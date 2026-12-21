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

import { RequiresFeature } from '@/app/features/requires-feature.decorator'
import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { PayoutService } from '@/modules/ledger/application/services/payout.service'
import { ReportService } from '@/modules/ledger/application/services/report.service'
import {
  OutstandingShareQueryDto,
  PayProviderDto,
  PayoutQueryDto,
  ReportQueryDto,
  TransactionQueryDto,
  UpdateSettingsDto,
} from '@/modules/ledger/presentation/dtos/ledger-request.dto'
import {
  OutstandingShareListDto,
  PayoutDto,
  PayoutPageDto,
  PlatformReportDto,
  SettingsDto,
  TransactionListDto,
} from '@/modules/ledger/presentation/dtos/ledger-response.dto'
import { Roles } from '@/shared-kernel/infrastructure/decorators/roles.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

@ApiTags('marketplace-admin')
@ApiBearerAuth()
@Roles('ADMIN')
@UseInterceptors(RevalidateInterceptor)
@RequiresFeature('accounting')
@Controller('marketplace/admin')
export class AdminLedgerController {
  constructor(
    private readonly ledger: LedgerService,
    private readonly reports: ReportService,
    private readonly payouts: PayoutService,
  ) {}

  @Get('settings')
  @ApiOperation({ summary: 'Get fee settings' })
  @ApiResponse({ status: 200, type: SettingsDto })
  getSettings(): Promise<SettingsDto> {
    return this.ledger.getSettings()
  }

  @Patch('settings')
  @ApiOperation({ summary: 'Update fee settings' })
  @ApiResponse({ status: 200, type: SettingsDto })
  updateSettings(@Body() dto: UpdateSettingsDto): Promise<SettingsDto> {
    return this.ledger.updateSettings(dto)
  }

  @Get('transactions')
  @UseEnvelope()
  @ApiOperation({ summary: 'List transactions across the marketplace' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(@Query() query: TransactionQueryDto): Promise<TransactionListDto> {
    return this.ledger.listAll(query)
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
  async listOutstanding(
    @Query() query: OutstandingShareQueryDto,
  ): Promise<OutstandingShareListDto> {
    return { object: 'list', data: await this.payouts.listOutstanding(query.providerId) }
  }

  @Get('payouts')
  @UseEnvelope()
  @ApiOperation({ summary: 'List provider payouts' })
  @ApiResponse({ status: 200, type: PayoutPageDto })
  listPayouts(@Query() query: PayoutQueryDto): Promise<PayoutPageDto> {
    return this.payouts.listPayouts(query)
  }

  @Post('providers/:id/payouts')
  @ApiOperation({ summary: 'Pay a provider everything that is owed' })
  @ApiResponse({ status: 201, type: PayoutDto })
  @ApiResponse({ status: 409, description: 'Nothing is owed, or the amount changed' })
  payProvider(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PayProviderDto,
  ): Promise<PayoutDto> {
    return this.payouts.payProvider(id, dto.expectedAmount)
  }
}
