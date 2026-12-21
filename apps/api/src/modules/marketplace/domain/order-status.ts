export const ORDER_STATUSES = [
  'init',
  'payment_pending',
  'paid_tobeshipped',
  'shipped',
  'completed',
  'cancelled',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  init: ['payment_pending', 'cancelled'],
  payment_pending: ['paid_tobeshipped', 'cancelled'],
  paid_tobeshipped: ['shipped'],
  shipped: ['completed'],
  completed: [],
  cancelled: [],
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return TRANSITIONS[from].includes(to)
}
