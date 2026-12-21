import { Injectable } from '@nestjs/common'

import type { CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common'
import type { Response } from 'express'
import type { Observable } from 'rxjs'

/**
 * Marketplace state (stock, orders, balances, moderation) changes with every purchase, so
 * clients must revalidate with the ETag instead of reusing a response for the default max-age.
 */
@Injectable()
export class RevalidateInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    context.switchToHttp().getResponse<Response>().setHeader('Cache-Control', 'private, no-cache')
    return next.handle()
  }
}
