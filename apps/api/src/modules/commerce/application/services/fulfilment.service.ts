import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common'

import { PURCHASE_ORDER_REPOSITORY } from '@/modules/commerce/application/ports/purchase-order.repository.port'
import { OrderViewAssembler } from '@/modules/commerce/application/services/order-view.assembler'
import { InvalidOrderTransitionError } from '@/modules/commerce/domain/errors'
import { toOffsetList, toOptionalPageRequest } from '@/shared-kernel/application/pagination'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'

import type {
  OrderListQuery,
  PurchaseOrderRepository,
} from '@/modules/commerce/application/ports/purchase-order.repository.port'
import type { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

/** Seller-side order flows: listing and fulfilment */
@Injectable()
export class FulfilmentService {
  constructor(
    @Inject(PURCHASE_ORDER_REPOSITORY) private readonly orders: PurchaseOrderRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    private readonly views: OrderViewAssembler,
  ) {}

  async listOrders(user: AuthUser, businessId: string, query: OrderListQuery = {}) {
    await this.merchants.requireManagedBy(user, businessId)
    const request = toOptionalPageRequest(query)
    const { items, total } = await this.orders.listPage(
      { businessId, status: query.status },
      request,
    )
    return toOffsetList({ items: await this.views.toViews(items), total }, request, (view) => view)
  }

  /** Fulfilment steps a merchant may take: paid → shipped → completed */
  async advanceOrder(user: AuthUser, orderId: string, to: 'shipped' | 'completed') {
    const order = await this.orders.findById(orderId)
    if (!order) throw new NotFoundException('Order not found')
    await this.merchants.requireManagedBy(user, order.businessId)
    try {
      order.advanceTo(to as PurchaseOrderStatus.SHIPPED | PurchaseOrderStatus.COMPLETED)
    } catch (error) {
      if (error instanceof InvalidOrderTransitionError) throw new ConflictException(error.message)
      throw error
    }
    if (!(await this.orders.saveTransition(order))) {
      throw new ConflictException('The order was changed by someone else')
    }
    return (await this.views.toViews(await this.orders.findByIds([order.id])))[0]!
  }
}
