import type { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'

export const PURCHASE_ORDER_REPOSITORY = Symbol('PURCHASE_ORDER_REPOSITORY')

export interface PurchaseOrderRepository {
  findById(id: string): Promise<PurchaseOrder | null>
  findByIds(ids: string[]): Promise<PurchaseOrder[]>
  /** Newest first */
  list(filter: { businessId?: string; payer?: string }): Promise<PurchaseOrder[]>
  createMany(orders: PurchaseOrder[]): Promise<void>
  /**
   * Compare-and-set on the status the order was loaded with.
   * @returns false when someone else changed the order in the meantime
   */
  saveTransition(order: PurchaseOrder): Promise<boolean>
}
