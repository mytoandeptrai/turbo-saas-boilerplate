import { Global, Module } from '@nestjs/common'

import { CREDIT_REPOSITORY } from '@/modules/credit/application/ports/credit.repository.port'
import { CreditService } from '@/modules/credit/application/services/credit.service'
import { CreditRepositoryImpl } from '@/modules/credit/infrastructure/repositories/credit.repository'
import { CreditController } from '@/modules/credit/presentation/controllers/credit.controller'
import { CREDIT_PORT } from '@/shared-kernel/application/ports/credit.port'

/**
 * Credit context: prepaid credit wallets. Buyers top up by buying a package;
 * the gateway spends credits through CREDIT_PORT.
 */
@Global() // @global-approved: CREDIT_PORT is consumed by gateway
@Module({
  controllers: [CreditController],
  providers: [
    CreditService,
    { provide: CREDIT_REPOSITORY, useClass: CreditRepositoryImpl },
    { provide: CREDIT_PORT, useExisting: CreditService },
  ],
  exports: [CREDIT_PORT],
})
export class CreditModule {}
