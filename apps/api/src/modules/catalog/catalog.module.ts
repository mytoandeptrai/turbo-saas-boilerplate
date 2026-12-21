import { Global, Module } from '@nestjs/common'

import { PRODUCT_REPOSITORY } from '@/modules/catalog/application/ports/product.repository.port'
import { CatalogService } from '@/modules/catalog/application/services/catalog.service'
import { ProductManagementService } from '@/modules/catalog/application/services/product-management.service'
import { ProductViewAssembler } from '@/modules/catalog/application/services/product-view.assembler'
import { ProductRepositoryImpl } from '@/modules/catalog/infrastructure/repositories/product.repository'
import { AdminProductController } from '@/modules/catalog/presentation/controllers/admin-product.controller'
import { CatalogController } from '@/modules/catalog/presentation/controllers/catalog.controller'
import { DiscoveryController } from '@/modules/catalog/presentation/controllers/discovery.controller'
import { SellerProductController } from '@/modules/catalog/presentation/controllers/seller-product.controller'
import { CATALOG_PORT } from '@/shared-kernel/application/ports/catalog.port'

/**
 * Catalog context: products (goods, data APIs, credit packages), public
 * discovery, seller product management with CSV import, and admin moderation.
 */
@Global() // @global-approved: CATALOG_PORT is consumed by gateway, commerce and credit
@Module({
  controllers: [
    CatalogController,
    DiscoveryController,
    SellerProductController,
    AdminProductController,
  ],
  providers: [
    CatalogService,
    ProductManagementService,
    ProductViewAssembler,
    { provide: PRODUCT_REPOSITORY, useClass: ProductRepositoryImpl },
    { provide: CATALOG_PORT, useExisting: ProductManagementService },
  ],
  exports: [CATALOG_PORT],
})
export class CatalogModule {}
