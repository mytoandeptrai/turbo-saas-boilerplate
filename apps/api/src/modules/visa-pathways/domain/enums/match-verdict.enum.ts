export const CriterionResult = {
  MET: 'MET',
  NOT_MET: 'NOT_MET',
  /** The requirement or the matching profile value is not known */
  UNKNOWN: 'UNKNOWN',
} as const

export type CriterionResult = (typeof CriterionResult)[keyof typeof CriterionResult]

/** Best outcome first. */
export const MatchVerdict = {
  /** Every stated criterion is met and applications are open */
  ELIGIBLE: 'ELIGIBLE',
  /** Criteria are met, but a place depends on a random ballot */
  ELIGIBLE_BALLOT: 'ELIGIBLE_BALLOT',
  /** Criteria are met, but the pathway is closed or not open yet */
  ELIGIBLE_NOT_OPEN: 'ELIGIBLE_NOT_OPEN',
  /** Nothing fails, but at least one criterion could not be judged */
  NEEDS_REVIEW: 'NEEDS_REVIEW',
  NOT_ELIGIBLE: 'NOT_ELIGIBLE',
} as const

export type MatchVerdict = (typeof MatchVerdict)[keyof typeof MatchVerdict]

export const MATCH_VERDICT_ORDER: readonly MatchVerdict[] = [
  MatchVerdict.ELIGIBLE,
  MatchVerdict.ELIGIBLE_BALLOT,
  MatchVerdict.ELIGIBLE_NOT_OPEN,
  MatchVerdict.NEEDS_REVIEW,
  MatchVerdict.NOT_ELIGIBLE,
]
