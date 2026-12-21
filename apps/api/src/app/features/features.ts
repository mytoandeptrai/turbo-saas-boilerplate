import type { Env } from '@/app/config/env.schema'

/** Capabilities outside Phase 1; the code stays, the routes answer 404 while a flag is off */
export const FEATURES = {
  ecommerce: 'FEATURE_ECOMMERCE',
  credits: 'FEATURE_CREDITS',
  sourcing: 'FEATURE_SOURCING',
  multiMerchant: 'FEATURE_MULTI_MERCHANT',
  accounting: 'FEATURE_ACCOUNTING',
} as const satisfies Record<string, keyof Env>

export type Feature = keyof typeof FEATURES
