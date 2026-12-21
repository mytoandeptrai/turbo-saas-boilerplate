import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseInterceptors,
} from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { ReportService } from '@/modules/ledger/application/services/report.service'
import { SaSyncService } from '@/modules/ledger/application/services/sa-sync.service'
import {
  ReportQueryDto,
  TransactionQueryDto,
  UnknownIncomingQueryDto,
} from '@/modules/ledger/presentation/dtos/ledger-request.dto'
import {
  BusinessRevenueDto,
  SaSyncStatusDto,
  SellerSummaryDto,
  TransactionListDto,
  UnknownIncomingListDto,
} from '@/modules/ledger/presentation/dtos/ledger-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-seller')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/seller/businesses/:businessId')
export class SellerLedgerController {
  constructor(
    private readonly ledger: LedgerService,
    private readonly reports: ReportService,
    private readonly sync: SaSyncService,
  ) {}

  @Get('transactions')
  @UseEnvelope()
  @ApiOperation({ summary: 'List transactions of a business' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: TransactionQueryDto,
  ): Promise<TransactionListDto> {
    return this.ledger.listOfBusiness(user, businessId, query)
  }

  @Get('revenue')
  @ApiOperation({ summary: 'Total revenue of a business' })
  @ApiResponse({ status: 200, type: BusinessRevenueDto })
  revenue(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<BusinessRevenueDto> {
    return this.ledger.revenueOfBusiness(user, businessId)
  }

  @Get('incoming')
  @UseEnvelope()
  @ApiOperation({ summary: 'Money received outside the marketplace (unknown_incoming)' })
  @ApiResponse({ status: 200, type: UnknownIncomingListDto })
  unknownIncoming(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: UnknownIncomingQueryDto,
  ): Promise<UnknownIncomingListDto> {
    return this.sync.listUnknownIncoming(user, businessId, query)
  }

  @Get('sync')
  @ApiOperation({ summary: 'When the SA transactions were last synced, and the last error' })
  @ApiResponse({ status: 200, type: SaSyncStatusDto })
  syncStatus(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<SaSyncStatusDto> {
    return this.sync.statusOf(user, businessId)
  }

  @Post('sync')
  @HttpCode(202)
  @ApiOperation({
    summary: 'Queue a sync of the SA transactions',
    description:
      'Answers at once with `syncing: true`; a single worker does the sync. Poll `GET sync` until `syncing` is false: `lastSyncedAt` and `syncError` then hold the result. Asking again while a sync is queued changes nothing.',
  })
  @ApiResponse({ status: 202, type: SaSyncStatusDto })
  @ApiResponse({ status: 409, description: 'The business has no Signet API key' })
  syncNow(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<SaSyncStatusDto> {
    return this.sync.syncNow(user, businessId)
  }

  @Get('summary')
  @ApiOperation({ summary: 'Revenue summary of a business' })
  @ApiResponse({ status: 200, type: SellerSummaryDto })
  summary(
    @User() user: AuthUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Query() query: ReportQueryDto,
  ): Promise<SellerSummaryDto> {
    return this.reports.businessSummary(user, businessId, query.days)
  }
}
