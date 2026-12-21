import { describe, expect, it } from 'vitest'

import { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import { PurchaseOrderStatus as S } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
import { InvalidOrderTransitionError } from '@/modules/commerce/domain/errors'

const place = () => {
  const order = PurchaseOrder.place({
    id: 'o1',
    orderNo: 'ORD-1',
    businessId: 'b1',
    payer: '0xbuyer',
    customerName: 'An',
    customerEmail: 'an@example.com',
    shippingAddress: '1 Le Loi',
  })
  order.addLine({
    productId: 'p1',
    slug: 'beans',
    name: 'Beans',
    quantity: 2,
    unitPrice: 5_000_000n,
  })
  return order
}

describe('purchase order state machine', () => {
  it('follows init → payment_pending → paid_tobeshipped → shipped → completed', () => {
    expect(PurchaseOrder.canTransition(S.INIT, S.PAYMENT_PENDING)).toBe(true)
    expect(PurchaseOrder.canTransition(S.PAYMENT_PENDING, S.PAID)).toBe(true)
    expect(PurchaseOrder.canTransition(S.PAID, S.SHIPPED)).toBe(true)
    expect(PurchaseOrder.canTransition(S.SHIPPED, S.COMPLETED)).toBe(true)
  })

  it('only releases unpaid orders', () => {
    expect(PurchaseOrder.canTransition(S.INIT, S.CANCELLED)).toBe(true)
    expect(PurchaseOrder.canTransition(S.PAYMENT_PENDING, S.CANCELLED)).toBe(true)
    expect(PurchaseOrder.canTransition(S.PAID, S.CANCELLED)).toBe(false)
  })

  it('never skips payment', () => {
    expect(PurchaseOrder.canTransition(S.INIT, S.PAID)).toBe(false)
    expect(PurchaseOrder.canTransition(S.COMPLETED, S.SHIPPED)).toBe(false)
  })
})

describe('purchaseOrder', () => {
  it('totals its lines and awaits payment', () => {
    const order = place()
    expect(order.total).toBe(10_000_000n)
    expect(order.status).toBe(S.PAYMENT_PENDING)
    expect(order.persistedStatus).toBeNull()
  })

  it('is paid once, then shipped and completed', () => {
    const order = place()
    order.markPaid('0xhash')
    expect(order.toProps().txHash).toBe('0xhash')
    expect(() => order.markPaid('0xother')).toThrow(InvalidOrderTransitionError)
    order.advanceTo(S.SHIPPED)
    order.advanceTo(S.COMPLETED)
    expect(order.status).toBe(S.COMPLETED)
  })

  it('cannot be cancelled after payment or shipped before it', () => {
    const order = place()
    expect(() => order.advanceTo(S.SHIPPED)).toThrow(InvalidOrderTransitionError)
    order.markPaid(null)
    expect(() => order.cancel()).toThrow(InvalidOrderTransitionError)
  })
})
