export const MatchCategory = {
  /** Meets or exceeds every known threshold */
  SAFETY: 'SAFETY',
  /** Misses at least one threshold, but only narrowly */
  TARGET: 'TARGET',
  /** Clearly below at least one threshold */
  REACH: 'REACH',
} as const

export type MatchCategory = (typeof MatchCategory)[keyof typeof MatchCategory]
