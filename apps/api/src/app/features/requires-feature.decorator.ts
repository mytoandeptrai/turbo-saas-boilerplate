import { SetMetadata } from '@nestjs/common'

import type { Feature } from '@/app/features/features'

export const FEATURE_KEY = 'requiredFeature'

/** The route (or every route of the controller) exists only while the feature is enabled */
export const RequiresFeature = (feature: Feature) => SetMetadata(FEATURE_KEY, feature)
