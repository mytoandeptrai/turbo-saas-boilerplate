import { Inject, Injectable } from '@nestjs/common'

import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'

import type { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'

/** Builds order read models, joining the merchant name through MERCHANT_PORT */
@Injectable()
export class OrderViewAssembler {
  constructor(@Inject(MERCHANT_PORT) private readonly merchants: MerchantPort) {}

  async toViews(orders: PurchaseOrder[]) {
    const businesses = await this.merchants.findByIds(orders.map((order) => order.businessId))
    const nameOf = new Map(businesses.map((business) => [business.id, business.name]))
    return orders.map((order) => {
      const props = order.toProps()
      return {
        id: props.id,
        orderNo: props.orderNo,
        businessId: props.businessId,
        businessName: nameOf.get(props.businessId) ?? '',
        payer: props.payer,
        customerName: props.customerName,
        customerEmail: props.customerEmail,
        shippingAddress: props.shippingAddress,
        status: props.status as string,
        items: props.items,
        total: props.total.toString(),
        txHash: props.txHash,
        createdAt: props.createdAt,
        updatedAt: props.updatedAt,
      }
    })
  }
}
