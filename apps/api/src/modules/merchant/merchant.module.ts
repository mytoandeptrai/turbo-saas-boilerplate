import { Global, Module } from '@nestjs/common'

import { BUSINESS_REPOSITORY } from '@/modules/merchant/application/ports/business.repository.port'
import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import { BusinessRepositoryImpl } from '@/modules/merchant/infrastructure/repositories/business.repository'
import { AdminMerchantController } from '@/modules/merchant/presentation/controllers/admin-merchant.controller'
import { MerchantController } from '@/modules/merchant/presentation/controllers/merchant.controller'
import { ProfileController } from '@/modules/merchant/presentation/controllers/profile.controller'
import { SellerBusinessController } from '@/modules/merchant/presentation/controllers/seller-business.controller'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'

/**
 * Merchant context: business registration, smart accounts, admin approval
 * and the public merchant directory. Other contexts read merchants and check
 * tenant access through MERCHANT_PORT.
 */
@Global() // @global-approved: MERCHANT_PORT is consumed by catalog, sourcing, gateway, commerce, credit and ledger
@Module({
  controllers: [
    MerchantController,
    ProfileController,
    SellerBusinessController,
    AdminMerchantController,
  ],
  providers: [
    MerchantService,
    { provide: BUSINESS_REPOSITORY, useClass: BusinessRepositoryImpl },
    { provide: MERCHANT_PORT, useExisting: MerchantService },
  ],
  exports: [MERCHANT_PORT],
})
export class MerchantModule {}
