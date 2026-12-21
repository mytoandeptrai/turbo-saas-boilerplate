import { DomainEvent } from '@/shared-kernel/domain/events'

export class BusinessRegisteredEvent extends DomainEvent {
  constructor(
    public readonly businessId: string,
    public readonly ownerId: string,
  ) {
    super()
  }
}
