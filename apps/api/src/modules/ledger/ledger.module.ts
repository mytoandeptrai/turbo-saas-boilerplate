import { Global, Module } from '@nestjs/common'

import { PAYOUT_REPOSITORY } from '@/modules/ledger/application/ports/payout.repository.port'
import { SA_TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/sa-transaction.repository.port'
import { SETTINGS_REPOSITORY } from '@/modules/ledger/application/ports/settings.repository.port'
import { TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/transaction.repository.port'
import { LedgerService } from '@/modules/ledger/application/services/ledger.service'
import { PayoutService } from '@/modules/ledger/application/services/payout.service'
import { ReportService } from '@/modules/ledger/application/services/report.service'
import { SaSyncScheduler } from '@/modules/ledger/application/services/sa-sync.scheduler'
import { SaSyncService } from '@/modules/ledger/application/services/sa-sync.service'
import { SalesStatsService } from '@/modules/ledger/application/services/sales-stats.service'
import { PayoutRepositoryImpl } from '@/modules/ledger/infrastructure/repositories/payout.repository'
import { SaTransactionRepositoryImpl } from '@/modules/ledger/infrastructure/repositories/sa-transaction.repository'
import { SettingsRepositoryImpl } from '@/modules/ledger/infrastructure/repositories/settings.repository'
import { TransactionRepositoryImpl } from '@/modules/ledger/infrastructure/repositories/transaction.repository'
import { AdminLedgerController } from '@/modules/ledger/presentation/controllers/admin-ledger.controller'
import { BuyerTransactionController } from '@/modules/ledger/presentation/controllers/buyer-transaction.controller'
import { SellerLedgerController } from '@/modules/ledger/presentation/controllers/seller-ledger.controller'
import { LEDGER_PORT } from '@/shared-kernel/application/ports/ledger.port'
import { SALES_STATS_PORT } from '@/shared-kernel/application/ports/sales-stats.port'

/**
 * Ledger context: the book of record. Records every settlement with its
 * revenue, fees and cost lines, owns the fee settings, and produces reports,
 * reconciliation and provider payouts.
 */
@Global() // @global-approved: LEDGER_PORT and SALES_STATS_PORT are consumed by gateway, commerce, credit and catalog
@Module({
  controllers: [BuyerTransactionController, SellerLedgerController, AdminLedgerController],
  providers: [
    LedgerService,
    SalesStatsService,
    ReportService,
    PayoutService,
    SaSyncService,
    SaSyncScheduler,
    { provide: SA_TRANSACTION_REPOSITORY, useClass: SaTransactionRepositoryImpl },
    { provide: TRANSACTION_REPOSITORY, useClass: TransactionRepositoryImpl },
    { provide: SETTINGS_REPOSITORY, useClass: SettingsRepositoryImpl },
    { provide: PAYOUT_REPOSITORY, useClass: PayoutRepositoryImpl },
    { provide: LEDGER_PORT, useExisting: LedgerService },
    { provide: SALES_STATS_PORT, useExisting: SalesStatsService },
  ],
  exports: [LEDGER_PORT, SALES_STATS_PORT],
})
export class LedgerModule {}
