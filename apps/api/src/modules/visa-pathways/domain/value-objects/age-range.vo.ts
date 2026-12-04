import { CriterionResult } from '@/modules/visa-pathways/domain/enums/match-verdict.enum'

/**
 * Age range value object
 *
 * Inclusive age limits of a visa; either bound may be open.
 */
export class AgeRange {
  private constructor(
    readonly min: number | null,
    readonly max: number | null,
  ) {}

  static create(min: number | null | undefined, max: number | null | undefined): AgeRange {
    const lower = min ?? null
    const upper = max ?? null
    for (const bound of [lower, upper]) {
      if (bound !== null && (!Number.isInteger(bound) || bound < 0)) {
        throw new Error(`Age bound ${bound} must be a non-negative integer`)
      }
    }
    if (lower !== null && upper !== null && lower > upper) {
      throw new Error(`Minimum age ${lower} is above maximum age ${upper}`)
    }
    return new AgeRange(lower, upper)
  }

  get isOpen(): boolean {
    return this.min === null && this.max === null
  }

  includes(age: number): boolean {
    return (this.min === null || age >= this.min) && (this.max === null || age <= this.max)
  }

  /** Years the applicant can still wait before ageing out, or null without an upper limit. */
  yearsLeft(age: number): number | null {
    return this.max === null ? null : this.max - age
  }

  evaluate(age: number | undefined): CriterionResult {
    if (this.isOpen) return CriterionResult.MET
    if (age === undefined) return CriterionResult.UNKNOWN
    return this.includes(age) ? CriterionResult.MET : CriterionResult.NOT_MET
  }
}
