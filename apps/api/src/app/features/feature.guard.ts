import { Injectable, NotFoundException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { FeatureFlags } from '@/app/features/feature-flags.service'
import { FEATURE_KEY } from '@/app/features/requires-feature.decorator'

import type { Feature } from '@/app/features/features'
import type { CanActivate, ExecutionContext } from '@nestjs/common'

/** Hides the routes of a disabled feature: they answer 404 as if they did not exist */
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly features: FeatureFlags,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const feature = this.reflector.getAllAndOverride<Feature | undefined>(FEATURE_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (feature && !this.features.isEnabled(feature)) throw new NotFoundException()
    return true
  }
}
