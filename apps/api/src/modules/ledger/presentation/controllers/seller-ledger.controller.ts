import { Controller, Get, Param, ParseUUIDPipe, Query, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { ReportService } from '@/modules/ledger/application/services/report.service'
import {
  ReportQueryDto,
  TransactionQueryDto,
} from '@/modules/ledger/presentation/dtos/ledger-request.dto'
import {
  BusinessRevenueDto,
  SellerSummaryDto,
  TransactionListDto,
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
