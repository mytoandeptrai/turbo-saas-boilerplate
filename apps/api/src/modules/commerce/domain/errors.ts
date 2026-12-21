import type { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'

export class InvalidOrderTransitionError extends Error {
  constructor(
    readonly from: PurchaseOrderStatus,
    readonly to: PurchaseOrderStatus,
  ) {
    super(`An order cannot move from ${from} to ${to}`)
  }
}
