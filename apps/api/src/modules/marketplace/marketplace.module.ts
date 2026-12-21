import { Module } from '@nestjs/common'

import { DATA_SOURCE_PORT } from '@/modules/marketplace/application/ports/data-source.port'
import { FACILITATOR_PORT } from '@/modules/marketplace/application/ports/facilitator.port'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import { AccessService } from '@/modules/marketplace/application/services/access.service'
import { AdminService } from '@/modules/marketplace/application/services/admin.service'
import { CatalogService } from '@/modules/marketplace/application/services/catalog.service'
import { CommerceService } from '@/modules/marketplace/application/services/commerce.service'
import { GatewayService } from '@/modules/marketplace/application/services/gateway.service'
import { ReportService } from '@/modules/marketplace/application/services/report.service'
import { SellerService } from '@/modules/marketplace/application/services/seller.service'
import { SandboxDataSource } from '@/modules/marketplace/infrastructure/adapters/sandbox-data-source'
import { SandboxFacilitator } from '@/modules/marketplace/infrastructure/adapters/sandbox-facilitator'
import { MarketplaceRepositoryImpl } from '@/modules/marketplace/infrastructure/repositories/marketplace.repository'
import { AdminController } from '@/modules/marketplace/presentation/controllers/admin.controller'
import { BuyerController } from '@/modules/marketplace/presentation/controllers/buyer.controller'
import { CatalogController } from '@/modules/marketplace/presentation/controllers/catalog.controller'
import { GatewayController } from '@/modules/marketplace/presentation/controllers/gateway.controller'
import { SellerController } from '@/modules/marketplace/presentation/controllers/seller.controller'

/**
 * Agent data marketplace: catalog, x402 gateway, commerce, credits,
 * seller portal, admin operations and accounting.
 *
 * Signet (payment verification and settlement) and upstream data sources sit
 * behind ports; the sandbox adapters are wired here.
 */
@Module({
  controllers: [
    CatalogController,
    GatewayController,
    BuyerController,
    SellerController,
    AdminController,
  ],
  providers: [
    AccessService,
    CatalogService,
    GatewayService,
    CommerceService,
    SellerService,
    AdminService,
    ReportService,
    { provide: MARKETPLACE_REPOSITORY, useClass: MarketplaceRepositoryImpl },
    { provide: FACILITATOR_PORT, useClass: SandboxFacilitator },
    { provide: DATA_SOURCE_PORT, useClass: SandboxDataSource },
  ],
})
export class MarketplaceModule {}
