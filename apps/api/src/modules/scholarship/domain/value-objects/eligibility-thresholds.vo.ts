import { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'

export type GpaScale = 4 | 10

export interface StudentProfile {
  gpa?: number
  gpaScale?: GpaScale
  ielts?: number
  toefl?: number
  /** Years of full-time work after graduation */
  workExpYears?: number
  age?: number
}

export const MatchCriterion = {
  GPA: 'GPA',
  IELTS: 'IELTS',
  TOEFL: 'TOEFL',
  WORK_EXPERIENCE: 'WORK_EXPERIENCE',
  AGE: 'AGE',
} as const

export type MatchCriterion = (typeof MatchCriterion)[keyof typeof MatchCriterion]

export const MatchReasonStatus = {
  /** The requirement is met */
  MET: 'MET',
  /** The requirement is missed, but only narrowly */
  CLOSE: 'CLOSE',
  /** The requirement is clearly missed */
  MISSING: 'MISSING',
  /** Nothing is required, but the selection favours what the student has */
  ADVANTAGE: 'ADVANTAGE',
} as const

export type MatchReasonStatus = (typeof MatchReasonStatus)[keyof typeof MatchReasonStatus]

/** Why one criterion pulled a match up or down */
export interface MatchReason {
  criterion: MatchCriterion
  status: MatchReasonStatus
  /** Threshold on the student's own scale; null when nothing is required */
  required: number | null
  actual: number
}

export interface MatchAssessment {
  /** Null when no criterion could be judged */
  category: MatchCategory | null
  reasons: MatchReason[]
}

export interface EligibilityThresholdsProps {
  minGpa?: number | null
  gpaScale?: number | null
  minIelts?: number | null
  minToefl?: number | null
  minWorkExpYears?: number | null
  /** Selection weighs professional experience, with or without a stated minimum */
  valuesWorkExperience?: boolean
  maxAge?: number | null
}

/** A gap of at most 5% of the GPA scale (0.2 on 4.0, 0.5 on 10) still counts as "close". */
const GPA_TARGET_TOLERANCE = 0.05
/** One IELTS half band below the requirement still counts as "close". */
const IELTS_TARGET_TOLERANCE = 0.5
/** Experience that counts as an asset where a selection favours it without a minimum. */
const NOTABLE_WORK_EXP_YEARS = 2
/** Five TOEFL iBT points below the requirement still count as "close". */
const TOEFL_TARGET_TOLERANCE = 5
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
  readonly #valuesWorkExperience: boolean
  readonly #maxAge: number | null

  private constructor(
    minGpa: number | null,
    gpaScale: GpaScale | null,
    minIelts: number | null,
    minToefl: number | null,
    minWorkExpYears: number | null,
    valuesWorkExperience: boolean,
    maxAge: number | null,
  ) {
    this.#minGpa = minGpa
    this.#gpaScale = gpaScale
    this.#minIelts = minIelts
    this.#minToefl = minToefl
    this.#minWorkExpYears = minWorkExpYears
    this.#valuesWorkExperience = valuesWorkExperience
    this.#maxAge = maxAge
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
    const maxAge = props.maxAge ?? null
    if (maxAge !== null && (!Number.isInteger(maxAge) || maxAge < 0)) {
      throw new Error('maxAge must be a non-negative whole number')
    }
    return new EligibilityThresholds(
      minGpa,
      minGpa === null ? null : (gpaScale as GpaScale),
      minIelts,
      minToefl,
      minWorkExpYears,
      props.valuesWorkExperience ?? false,
      maxAge,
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

  get valuesWorkExperience(): boolean {
    return this.#valuesWorkExperience
  }

  get maxAge(): number | null {
    return this.#maxAge
  }

  /** The GPA requirement expressed on another scale, or null when there is none. */
  minGpaOnScale(scale: GpaScale): number | null {
    if (this.#minGpa === null || this.#gpaScale === null) return null
    return (this.#minGpa / this.#gpaScale) * scale
  }

  /** The overall category of `assess`. */
  match(profile: StudentProfile): MatchCategory | null {
    return this.assess(profile).category
  }

  /**
   * Judge a student profile against these thresholds, criterion by criterion.
   *
   * A criterion is only judged when both the threshold and the matching
   * profile value are known. The overall category is the worst one, or null
   * when nothing could be judged: an unstated requirement is not a match.
   */
  assess(profile: StudentProfile): MatchAssessment {
    const reasons = [
      this.#assessGpa(profile),
      this.#assessLanguage(profile),
      this.#assessWorkExperience(profile),
      this.#assessAge(profile),
    ].filter((reason) => reason !== null)
    const statuses = new Set(reasons.map((reason) => reason.status))

    let category: MatchCategory | null = null
    if (statuses.has(MatchReasonStatus.MISSING)) category = MatchCategory.REACH
    else if (statuses.has(MatchReasonStatus.CLOSE)) category = MatchCategory.TARGET
    else if (reasons.length > 0) category = MatchCategory.SAFETY
    return { category, reasons }
  }

  #assessGpa(profile: StudentProfile): MatchReason | null {
    if (this.#minGpa === null || this.#gpaScale === null) return null
    if (profile.gpa === undefined || profile.gpaScale === undefined) return null
    const gap = this.#minGpa / this.#gpaScale - profile.gpa / profile.gpaScale
    let status: MatchReasonStatus = MatchReasonStatus.MISSING
    if (gap <= EPSILON) status = MatchReasonStatus.MET
    else if (gap <= GPA_TARGET_TOLERANCE + EPSILON) status = MatchReasonStatus.CLOSE
    return {
      criterion: MatchCriterion.GPA,
      status,
      required: this.minGpaOnScale(profile.gpaScale),
      actual: profile.gpa,
    }
  }

  /** Either test satisfies the language requirement, so the better result counts. */
  #assessLanguage(profile: StudentProfile): MatchReason | null {
    const results = [this.#assessIelts(profile), this.#assessToefl(profile)].filter(
      (reason) => reason !== null,
    )
    const order: MatchReasonStatus[] = [
      MatchReasonStatus.MET,
      MatchReasonStatus.CLOSE,
      MatchReasonStatus.MISSING,
    ]
    return results.toSorted((a, b) => order.indexOf(a.status) - order.indexOf(b.status))[0] ?? null
  }

  #assessIelts(profile: StudentProfile): MatchReason | null {
    if (this.#minIelts === null || profile.ielts === undefined) return null
    const gap = this.#minIelts - profile.ielts
    let status: MatchReasonStatus = MatchReasonStatus.MISSING
    if (gap <= 0) status = MatchReasonStatus.MET
    else if (gap <= IELTS_TARGET_TOLERANCE) status = MatchReasonStatus.CLOSE
    return {
      criterion: MatchCriterion.IELTS,
      status,
      required: this.#minIelts,
      actual: profile.ielts,
    }
  }

  #assessToefl(profile: StudentProfile): MatchReason | null {
    if (this.#minToefl === null || profile.toefl === undefined) return null
    const gap = this.#minToefl - profile.toefl
    let status: MatchReasonStatus = MatchReasonStatus.MISSING
    if (gap <= 0) status = MatchReasonStatus.MET
    else if (gap <= TOEFL_TARGET_TOLERANCE) status = MatchReasonStatus.CLOSE
    return {
      criterion: MatchCriterion.TOEFL,
      status,
      required: this.#minToefl,
      actual: profile.toefl,
    }
  }

  /**
   * A stated minimum is a hard condition: experience short of it cannot be
   * made up elsewhere. Without a minimum, solid experience counts in the
   * student's favour only where the selection weighs it.
   */
  #assessWorkExperience(profile: StudentProfile): MatchReason | null {
    if (profile.workExpYears === undefined) return null
    const base = { criterion: MatchCriterion.WORK_EXPERIENCE, actual: profile.workExpYears }
    if (this.#minWorkExpYears !== null) {
      const met = profile.workExpYears >= this.#minWorkExpYears
      return {
        ...base,
        status: met ? MatchReasonStatus.MET : MatchReasonStatus.MISSING,
        required: this.#minWorkExpYears,
      }
    }
    if (this.#valuesWorkExperience && profile.workExpYears >= NOTABLE_WORK_EXP_YEARS) {
      return { ...base, status: MatchReasonStatus.ADVANTAGE, required: null }
    }
    return null
  }

  /** An age limit is a hard condition: `required` is the oldest age accepted. */
  #assessAge(profile: StudentProfile): MatchReason | null {
    if (this.#maxAge === null || profile.age === undefined) return null
    return {
      criterion: MatchCriterion.AGE,
      status: profile.age <= this.#maxAge ? MatchReasonStatus.MET : MatchReasonStatus.MISSING,
      required: this.#maxAge,
      actual: profile.age,
    }
  }
}
