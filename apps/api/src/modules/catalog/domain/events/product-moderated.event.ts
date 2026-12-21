import { DomainEvent } from '@/shared-kernel/domain/events'

/** An admin hid a product or restored it */
export class ProductModeratedEvent extends DomainEvent {
  constructor(
    public readonly productId: string,
    public readonly hidden: boolean,
  ) {
    super()
  }
}
