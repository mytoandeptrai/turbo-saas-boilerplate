import { createParamDecorator } from '@nestjs/common'

import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'
import type { ExecutionContext } from '@nestjs/common'

/** The authenticated user attached by the global JWT guard */
export const User = createParamDecorator((_: unknown, context: ExecutionContext): CurrentUser => {
  return context.switchToHttp().getRequest<{ user: CurrentUser }>().user
})
