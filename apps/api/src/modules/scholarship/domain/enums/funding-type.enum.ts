export const FundingType = {
  FULL_RIDE: 'FULL_RIDE',
  FULL_TUITION: 'FULL_TUITION',
  PARTIAL_TUITION: 'PARTIAL_TUITION',
  STIPEND_ONLY: 'STIPEND_ONLY',
} as const

export type FundingType = (typeof FundingType)[keyof typeof FundingType]

/** Higher rank = more generous funding. */
const FUNDING_TIER_RANK: Record<FundingType, number> = {
  STIPEND_ONLY: 1,
  PARTIAL_TUITION: 2,
  FULL_TUITION: 3,
  FULL_RIDE: 4,
}

/** Funding types that are at least as generous as `minimum`. */
export function fundingTiersAtLeast(minimum: FundingType): FundingType[] {
  return Object.values(FundingType).filter(
    (type) => FUNDING_TIER_RANK[type] >= FUNDING_TIER_RANK[minimum],
  )
}
