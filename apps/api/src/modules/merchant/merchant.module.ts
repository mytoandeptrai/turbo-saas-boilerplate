import { Global, Module } from '@nestjs/common'

import { BUSINESS_REPOSITORY } from '@/modules/merchant/application/ports/business.repository.port'
import { MERCHANT_ACCOUNT_REPOSITORY } from '@/modules/merchant/application/ports/merchant-account.repository.port'
import { MerchantService } from '@/modules/merchant/application/services/merchant.service'
import { SignetConnectionService } from '@/modules/merchant/application/services/signet-connection.service'
import { SignetKeyringImpl } from '@/modules/merchant/infrastructure/adapters/signet-keyring'
import { BusinessRepositoryImpl } from '@/modules/merchant/infrastructure/repositories/business.repository'
import { MerchantAccountRepositoryImpl } from '@/modules/merchant/infrastructure/repositories/merchant-account.repository'
import { AdminMerchantController } from '@/modules/merchant/presentation/controllers/admin-merchant.controller'
import { MerchantController } from '@/modules/merchant/presentation/controllers/merchant.controller'
import { ProfileController } from '@/modules/merchant/presentation/controllers/profile.controller'
import { SellerBusinessController } from '@/modules/merchant/presentation/controllers/seller-business.controller'
import { SignetConnectionController } from '@/modules/merchant/presentation/controllers/signet-connection.controller'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { SIGNET_KEYRING } from '@/shared-kernel/application/ports/signet-keyring.port'

/**
 * Merchant context: business registration, smart accounts, admin approval
 * and the public merchant directory. Other contexts read merchants and check
 * tenant access through MERCHANT_PORT.
 */
@Global() // @global-approved: SIGNET_KEYRING is consumed by ledger; MERCHANT_PORT is consumed by catalog, sourcing, gateway, commerce, credit and ledger
@Module({
  controllers: [
    MerchantController,
    ProfileController,
    SellerBusinessController,
    SignetConnectionController,
    AdminMerchantController,
  ],
  providers: [
    MerchantService,
    SignetConnectionService,
    { provide: MERCHANT_ACCOUNT_REPOSITORY, useClass: MerchantAccountRepositoryImpl },
    { provide: BUSINESS_REPOSITORY, useClass: BusinessRepositoryImpl },
    { provide: MERCHANT_PORT, useExisting: MerchantService },
    { provide: SIGNET_KEYRING, useClass: SignetKeyringImpl },
  ],
  exports: [MERCHANT_PORT, SIGNET_KEYRING],
})
export class MerchantModule {}
