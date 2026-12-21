import { Inject, Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { FEATURES } from '@/app/features/features'

import type { Env } from '@/app/config/env.schema'
import type { Feature } from '@/app/features/features'

@Injectable()
export class FeatureFlags {
  constructor(@Inject(ConfigService) private readonly config: ConfigService<Env, true>) {}

  isEnabled(feature: Feature): boolean {
    return this.config.get(FEATURES[feature], { infer: true })
  }

  /** Product types and data source models that belong to a switched-off feature */
  hiddenProducts(): { excludeTypes: string[]; excludeSources: string[] } {
    return {
      excludeTypes: [
        ...(this.isEnabled('ecommerce') ? [] : ['ecommerce']),
        ...(this.isEnabled('credits') ? [] : ['prepaid_package']),
      ],
      excludeSources: this.isEnabled('sourcing') ? [] : ['B', 'C'],
    }
  }

  all(): Record<Feature, boolean> {
    return Object.fromEntries(
      Object.keys(FEATURES).map((feature) => [feature, this.isEnabled(feature as Feature)]),
    ) as Record<Feature, boolean>
  }
}
