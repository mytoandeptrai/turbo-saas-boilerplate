import type { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'

export const PURCHASE_ORDER_REPOSITORY = Symbol('PURCHASE_ORDER_REPOSITORY')

export interface PurchaseOrderFilter {
  businessId?: string
  payer?: string
  status?: string
}

export interface OrderListQuery {
  status?: string
  page?: number
  pageSize?: number
}

export interface PurchaseOrderRepository {
  findById(id: string): Promise<PurchaseOrder | null>
  findByIds(ids: string[]): Promise<PurchaseOrder[]>
  /** Newest first */
  listPage(filter: PurchaseOrderFilter, request: PageRequest): Promise<Page<PurchaseOrder>>
  createMany(orders: PurchaseOrder[]): Promise<void>
  /**
   * Compare-and-set on the status the order was loaded with.
   * @returns false when someone else changed the order in the meantime
   */
  saveTransition(order: PurchaseOrder): Promise<boolean>
}
