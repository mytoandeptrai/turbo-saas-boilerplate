import { Global, Module } from '@nestjs/common'

import { FeatureFlags } from '@/app/features/feature-flags.service'

@Global() // @global-approved: FeatureFlags is read by the global guard, catalog and gateway
@Module({ providers: [FeatureFlags], exports: [FeatureFlags] })
export class FeaturesModule {}
