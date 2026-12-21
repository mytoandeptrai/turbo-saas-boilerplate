import { DomainEvent } from '@/shared-kernel/domain/events'

import type { BusinessStatus } from '@/modules/merchant/domain/enums/business-status.enum'

export class BusinessStatusChangedEvent extends DomainEvent {
  constructor(
    public readonly businessId: string,
    public readonly from: BusinessStatus,
    public readonly to: BusinessStatus,
  ) {
    super()
  }
}
