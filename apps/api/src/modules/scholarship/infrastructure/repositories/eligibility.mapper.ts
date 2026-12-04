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
  })
}

/** Scale conversion leaves float noise (6.6 / 10 * 4 = 2.6399999999999997). */
function roundGpa(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

/**
 * Rows a student with this GPA / IELTS band / work experience qualifies for. A row without a
 * requirement always qualifies; GPAs are compared on the row's own scale.
 */
export function eligibilityWhere(criteria: {
  maxRequiredGpa?: { gpa: number; scale: GpaScale }
  maxRequiredIelts?: number
  maxRequiredWorkExpYears?: number
}) {
  const conditions: {
    OR: (
      | { minGpa: null }
      | { gpaScale: number; minGpa: { lte: number } }
      | { minIelts: null }
      | { minIelts: { lte: number } }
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
  if (criteria.maxRequiredIelts !== undefined) {
    conditions.push({ OR: [{ minIelts: null }, { minIelts: { lte: criteria.maxRequiredIelts } }] })
  }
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
