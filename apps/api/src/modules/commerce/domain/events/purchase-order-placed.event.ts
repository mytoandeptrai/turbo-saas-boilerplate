import { DomainEvent } from '@/shared-kernel/domain/events'

export class PurchaseOrderPlacedEvent extends DomainEvent {
  constructor(
    public readonly orderId: string,
    public readonly businessId: string,
    public readonly total: bigint,
  ) {
    super()
  }
}
