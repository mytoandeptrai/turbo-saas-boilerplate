import { DomainEvent } from '@/shared-kernel/domain/events'

export class ProductListedEvent extends DomainEvent {
  constructor(
    public readonly productId: string,
    public readonly businessId: string,
    public readonly slug: string,
  ) {
    super()
  }
}
