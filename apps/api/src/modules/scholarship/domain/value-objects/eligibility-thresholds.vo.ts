import { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'

export type GpaScale = 4 | 10

export interface StudentProfile {
  gpa?: number
  gpaScale?: GpaScale
  ielts?: number
}

export interface EligibilityThresholdsProps {
  minGpa?: number | null
  gpaScale?: number | null
  minIelts?: number | null
  minToefl?: number | null
  minWorkExpYears?: number | null
}

/** A gap of at most 5% of the GPA scale (0.2 on 4.0, 0.5 on 10) still counts as "close". */
const GPA_TARGET_TOLERANCE = 0.05
/** One IELTS half band below the requirement still counts as "close". */
const IELTS_TARGET_TOLERANCE = 0.5
/** Guards against floating-point noise when comparing normalized GPAs. */
const EPSILON = 1e-9

/**
 * Eligibility thresholds value object
 *
 * Hard academic and language requirements of a scholarship or program.
 * GPAs on different scales are compared as a fraction of their scale.
 */
export class EligibilityThresholds {
  readonly #minGpa: number | null
  readonly #gpaScale: GpaScale | null
  readonly #minIelts: number | null
  readonly #minToefl: number | null
  readonly #minWorkExpYears: number | null

  private constructor(
    minGpa: number | null,
    gpaScale: GpaScale | null,
    minIelts: number | null,
    minToefl: number | null,
    minWorkExpYears: number | null,
  ) {
    this.#minGpa = minGpa
    this.#gpaScale = gpaScale
    this.#minIelts = minIelts
    this.#minToefl = minToefl
    this.#minWorkExpYears = minWorkExpYears
  }

  static create(props: EligibilityThresholdsProps): EligibilityThresholds {
    const minGpa = props.minGpa ?? null
    const gpaScale = props.gpaScale ?? null
    if (minGpa !== null) {
      if (gpaScale !== 4 && gpaScale !== 10) {
        throw new Error('minGpa requires a gpaScale of 4 or 10')
      }
      if (minGpa < 0 || minGpa > gpaScale) {
        throw new Error(`minGpa ${minGpa} is outside the ${gpaScale}-point scale`)
      }
    }
    const minIelts = props.minIelts ?? null
    if (minIelts !== null && (minIelts < 0 || minIelts > 9)) {
      throw new Error(`minIelts ${minIelts} is outside the 0-9 band range`)
    }
    const minToefl = props.minToefl ?? null
    if (minToefl !== null && (minToefl < 0 || minToefl > 120)) {
      throw new Error(`minToefl ${minToefl} is outside the 0-120 range`)
    }
    const minWorkExpYears = props.minWorkExpYears ?? null
    if (minWorkExpYears !== null && minWorkExpYears < 0) {
      throw new Error('minWorkExpYears cannot be negative')
    }
    return new EligibilityThresholds(
      minGpa,
      minGpa === null ? null : (gpaScale as GpaScale),
      minIelts,
      minToefl,
      minWorkExpYears,
    )
  }

  get minGpa(): number | null {
    return this.#minGpa
  }

  get gpaScale(): GpaScale | null {
    return this.#gpaScale
  }

  get minIelts(): number | null {
    return this.#minIelts
  }

  get minToefl(): number | null {
    return this.#minToefl
  }

  get minWorkExpYears(): number | null {
    return this.#minWorkExpYears
  }

  /** The GPA requirement expressed on another scale, or null when there is none. */
  minGpaOnScale(scale: GpaScale): number | null {
    if (this.#minGpa === null || this.#gpaScale === null) return null
    return (this.#minGpa / this.#gpaScale) * scale
  }

  /**
   * Categorize a student profile against these thresholds.
   *
   * A criterion is only judged when both the threshold and the matching
   * profile value are known. The overall category is the worst one, or null
   * when nothing could be judged: an unstated requirement is not a match.
   */
  match(profile: StudentProfile): MatchCategory | null {
    const categories = new Set([this.#matchGpa(profile), this.#matchIelts(profile)])
    if (categories.has(MatchCategory.REACH)) return MatchCategory.REACH
    if (categories.has(MatchCategory.TARGET)) return MatchCategory.TARGET
    return categories.has(MatchCategory.SAFETY) ? MatchCategory.SAFETY : null
  }

  #matchGpa(profile: StudentProfile): MatchCategory | null {
    if (this.#minGpa === null || this.#gpaScale === null) return null
    if (profile.gpa === undefined || profile.gpaScale === undefined) return null
    const gap = this.#minGpa / this.#gpaScale - profile.gpa / profile.gpaScale
    if (gap <= EPSILON) return MatchCategory.SAFETY
    return gap <= GPA_TARGET_TOLERANCE + EPSILON ? MatchCategory.TARGET : MatchCategory.REACH
  }

  #matchIelts(profile: StudentProfile): MatchCategory | null {
    if (this.#minIelts === null || profile.ielts === undefined) return null
    const gap = this.#minIelts - profile.ielts
    if (gap <= 0) return MatchCategory.SAFETY
    return gap <= IELTS_TARGET_TOLERANCE ? MatchCategory.TARGET : MatchCategory.REACH
  }
}
