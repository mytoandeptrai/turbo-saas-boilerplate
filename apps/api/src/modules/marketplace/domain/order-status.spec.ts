import { describe, expect, it } from 'vitest'

import { canTransition } from '@/modules/marketplace/domain/order-status'

describe('order state machine', () => {
  it('follows init → payment_pending → paid_tobeshipped → shipped → completed', () => {
    expect(canTransition('init', 'payment_pending')).toBe(true)
    expect(canTransition('payment_pending', 'paid_tobeshipped')).toBe(true)
    expect(canTransition('paid_tobeshipped', 'shipped')).toBe(true)
    expect(canTransition('shipped', 'completed')).toBe(true)
  })

  it('only releases unpaid orders', () => {
    expect(canTransition('init', 'cancelled')).toBe(true)
    expect(canTransition('payment_pending', 'cancelled')).toBe(true)
    expect(canTransition('paid_tobeshipped', 'cancelled')).toBe(false)
  })

  it('never skips payment', () => {
    expect(canTransition('init', 'paid_tobeshipped')).toBe(false)
    expect(canTransition('completed', 'shipped')).toBe(false)
  })
})
