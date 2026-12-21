import { createParamDecorator } from '@nestjs/common'

import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'
import type { ExecutionContext } from '@nestjs/common'

/** The authenticated user attached by the global JWT guard */
export const User = createParamDecorator((_: unknown, context: ExecutionContext): AuthUser => {
  return context.switchToHttp().getRequest<{ user: AuthUser }>().user
})
