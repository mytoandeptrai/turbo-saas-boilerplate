import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'

export interface CuratedGuide {
  /** Null when the scholarship is not tied to one host country */
  countryCode: string | null
  /** Matched against the scholarship title */
  title: RegExp
  guide: Omit<ApplicationGuide, 'origin' | 'reviewedAt'>
}
