import { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

import type { GpaScale } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'
import type { Prisma } from '@workspace/database'

interface EligibilityColumns {
  minGpa: Prisma.Decimal | null
  gpaScale: number | null
  minIelts: Prisma.Decimal | null
  minToefl: number | null
  minWorkExpYears?: Prisma.Decimal | number | null
  valuesWorkExperience?: boolean
  maxAge?: number | null
}

export function toEligibility(row: EligibilityColumns): EligibilityThresholds {
  return EligibilityThresholds.create({
    minGpa: row.minGpa?.toNumber() ?? null,
    gpaScale: row.gpaScale,
    minIelts: row.minIelts?.toNumber() ?? null,
    minToefl: row.minToefl,
    minWorkExpYears:
      row.minWorkExpYears === null || row.minWorkExpYears === undefined
        ? null
        : Number(row.minWorkExpYears),
    valuesWorkExperience: row.valuesWorkExperience ?? false,
    maxAge: row.maxAge ?? null,
  })
}

/** Scale conversion leaves float noise (6.6 / 10 * 4 = 2.6399999999999997). */
function roundGpa(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

type LanguageCondition =
  | { minIelts: null }
  | { minIelts: { lte: number } }
  | { minToefl: null }
  | { minToefl: { lte: number } }

/**
 * Rows a student with this GPA / language score / work experience qualifies for. A row without a
 * requirement always qualifies; GPAs are compared on the row's own scale.
 */
export function eligibilityWhere(criteria: {
  maxRequiredGpa?: { gpa: number; scale: GpaScale }
  maxRequiredIelts?: number
  maxRequiredToefl?: number
  maxRequiredWorkExpYears?: number
}) {
  const conditions: {
    OR: (
      | { minGpa: null }
      | { gpaScale: number; minGpa: { lte: number } }
      | LanguageCondition
      | { AND: LanguageCondition[] }
      | { minWorkExpYears: null }
      | { minWorkExpYears: { lte: number } }
    )[]
  }[] = []

  if (criteria.maxRequiredGpa) {
    const { gpa, scale } = criteria.maxRequiredGpa
    const fraction = gpa / scale
    conditions.push({
      OR: [
        { minGpa: null },
        { gpaScale: 4, minGpa: { lte: roundGpa(fraction * 4) } },
        { gpaScale: 10, minGpa: { lte: roundGpa(fraction * 10) } },
      ],
    })
  }
  // Either test satisfies the language requirement: a row passes when one of
  // the student's scores meets its threshold, or none of them can be judged
  const met: LanguageCondition[] = []
  const unjudged: LanguageCondition[] = []
  if (criteria.maxRequiredIelts !== undefined) {
    met.push({ minIelts: { lte: criteria.maxRequiredIelts } })
    unjudged.push({ minIelts: null })
  }
  if (criteria.maxRequiredToefl !== undefined) {
    met.push({ minToefl: { lte: criteria.maxRequiredToefl } })
    unjudged.push({ minToefl: null })
  }
  if (met.length > 0) conditions.push({ OR: [{ AND: unjudged }, ...met] })
  if (criteria.maxRequiredWorkExpYears !== undefined) {
    conditions.push({
      OR: [
        { minWorkExpYears: null },
        { minWorkExpYears: { lte: criteria.maxRequiredWorkExpYears } },
      ],
    })
  }
  return conditions
}
