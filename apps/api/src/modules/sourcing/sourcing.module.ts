import { Global, Module } from '@nestjs/common'

import { SOURCING_REPOSITORY } from '@/modules/sourcing/application/ports/sourcing.repository.port'
import { SourcingService } from '@/modules/sourcing/application/services/sourcing.service'
import { SourcingRepositoryImpl } from '@/modules/sourcing/infrastructure/repositories/sourcing.repository'
import { AdminSourcingController } from '@/modules/sourcing/presentation/controllers/admin-sourcing.controller'
import { SellerProviderController } from '@/modules/sourcing/presentation/controllers/seller-provider.controller'
import { SOURCING_PORT } from '@/shared-kernel/application/ports/sourcing.port'

/**
 * Sourcing context: external data providers, their contracts and the
 * datasets bought from them (data models B and C).
 */
@Global() // @global-approved: SOURCING_PORT is consumed by catalog, gateway and ledger
@Module({
  controllers: [AdminSourcingController, SellerProviderController],
  providers: [
    SourcingService,
    { provide: SOURCING_REPOSITORY, useClass: SourcingRepositoryImpl },
    { provide: SOURCING_PORT, useExisting: SourcingService },
  ],
  exports: [SOURCING_PORT],
})
export class SourcingModule {}
