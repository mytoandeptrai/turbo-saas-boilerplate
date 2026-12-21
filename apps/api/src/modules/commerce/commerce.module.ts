import { Module } from '@nestjs/common'

import { PURCHASE_ORDER_REPOSITORY } from '@/modules/commerce/application/ports/purchase-order.repository.port'
import { CheckoutService } from '@/modules/commerce/application/services/checkout.service'
import { FulfilmentService } from '@/modules/commerce/application/services/fulfilment.service'
import { OrderViewAssembler } from '@/modules/commerce/application/services/order-view.assembler'
import { PurchaseOrderRepositoryImpl } from '@/modules/commerce/infrastructure/repositories/purchase-order.repository'
import { PurchaseOrderController } from '@/modules/commerce/presentation/controllers/order.controller'
import { SellerOrderController } from '@/modules/commerce/presentation/controllers/seller-order.controller'

/**
 * Commerce context: physical goods orders — checkout, payment,
 * cancellation and seller fulfilment.
 */
@Module({
  controllers: [PurchaseOrderController, SellerOrderController],
  providers: [
    CheckoutService,
    FulfilmentService,
    OrderViewAssembler,
    { provide: PURCHASE_ORDER_REPOSITORY, useClass: PurchaseOrderRepositoryImpl },
  ],
})
export class CommerceModule {}
