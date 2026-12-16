export const LaborProgramType = {
  /** Non-profit programme run by a state body */
  GOVERNMENT: 'GOVERNMENT',
  /** Route served by licensed sending companies or direct hiring */
  PRIVATE: 'PRIVATE',
} as const
export type LaborProgramType = (typeof LaborProgramType)[keyof typeof LaborProgramType]

export const LaborSourceType = {
  /** A government body or its agency */
  OFFICIAL: 'OFFICIAL',
  /** A company or aggregator site; not verified by an authority */
  THIRD_PARTY: 'THIRD_PARTY',
} as const
export type LaborSourceType = (typeof LaborSourceType)[keyof typeof LaborSourceType]

export const LaborAgencyStatus = {
  LISTED: 'LISTED',
  REMOVED: 'REMOVED',
} as const
export type LaborAgencyStatus = (typeof LaborAgencyStatus)[keyof typeof LaborAgencyStatus]

/** How a job order's sending organisation compares with the stored registries. */
export const AgencyCheck = {
  /** Published by a state body itself */
  STATE_BODY: 'STATE_BODY',
  LISTED: 'LISTED',
  REMOVED: 'REMOVED',
  /** A registry covers the country but no entry carries this name */
  NOT_FOUND: 'NOT_FOUND',
  /** No registry is stored for the country, or the page names no organisation */
  UNAVAILABLE: 'UNAVAILABLE',
} as const
export type AgencyCheck = (typeof AgencyCheck)[keyof typeof AgencyCheck]
