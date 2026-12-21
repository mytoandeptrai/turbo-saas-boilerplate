import { notFound } from 'next/navigation'

import { env } from '@/config/env'

/**
 * Capabilities outside Phase 1. The code stays; menus and pages are hidden while a flag is off.
 * Mirrors the FEATURE_* switches of the API, which answers 404 for the same routes.
 */
export const features = {
  ecommerce: env.NEXT_PUBLIC_FEATURE_ECOMMERCE,
  credits: env.NEXT_PUBLIC_FEATURE_CREDITS,
  sourcing: env.NEXT_PUBLIC_FEATURE_SOURCING,
  multiMerchant: env.NEXT_PUBLIC_FEATURE_MULTI_MERCHANT,
  accounting: env.NEXT_PUBLIC_FEATURE_ACCOUNTING,
} as const

export type Feature = keyof typeof features

/** Renders the not-found page for a route whose feature is switched off */
export function requireFeature(feature: Feature): void {
  if (!features[feature]) notFound()
}
