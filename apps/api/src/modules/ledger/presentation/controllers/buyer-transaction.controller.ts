import { Controller, Get, Query, UseInterceptors } from '@nestjs/common'
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger'

import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { TransactionListDto } from '@/modules/ledger/presentation/dtos/ledger-response.dto'
import { User } from '@/shared-kernel/infrastructure/decorators/current-user.decorator'
import { UseEnvelope } from '@/shared-kernel/infrastructure/decorators/use-envelope.decorator'
import { OffsetPaginationDto } from '@/shared-kernel/infrastructure/dtos/offset-pagination.dto'
import { RevalidateInterceptor } from '@/shared-kernel/infrastructure/interceptors/revalidate.interceptor'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

@ApiTags('marketplace-buyer')
@ApiBearerAuth()
@UseInterceptors(RevalidateInterceptor)
@Controller('marketplace/transactions')
export class BuyerTransactionController {
  constructor(private readonly ledger: LedgerService) {}

  @Get()
  @UseEnvelope()
  @ApiOperation({ summary: 'List my payments' })
  @ApiResponse({ status: 200, type: TransactionListDto })
  listTransactions(
    @User() user: AuthUser,
    @Query() query: OffsetPaginationDto,
  ): Promise<TransactionListDto> {
    return this.ledger.listPaidBy(user, query.page, query.pageSize)
  }
}
