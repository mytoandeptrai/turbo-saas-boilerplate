import {
  EDUCATION_LEVEL_ORDER,
  EducationLevel,
} from '@/modules/visa-pathways/domain/enums/education-level.enum'
import { CriterionResult } from '@/modules/visa-pathways/domain/enums/match-verdict.enum'

const KEYWORDS: readonly [RegExp, EducationLevel][] = [
  [/\b(?:phd|doctora\w*)\b/i, EducationLevel.PHD],
  [/\bmaster/i, EducationLevel.MASTER],
  // A bare "degree" means a bachelor's, unless it belongs to "master's degree" or "doctoral degree"
  [/\bbachelor|(?<!master['’]?s? )(?<!doctoral )\bdegree/i, EducationLevel.BACHELOR],
  [/\b(?:vocational|diploma|college|tertiary|2 years|two years)/i, EducationLevel.VOCATIONAL],
  [/\b(?:high school|secondary)/i, EducationLevel.HIGH_SCHOOL],
]

/**
 * Lowest education level that satisfies a requirement written in free text,
 * e.g. "Degree or at least 2 years of vocational training" needs VOCATIONAL.
 * Null when the wording names no recognisable level.
 */
export function minimumEducationLevel(
  requirement: string | null | undefined,
): EducationLevel | null {
  if (!requirement) return null
  const ranks = KEYWORDS.filter(([pattern]) => pattern.test(requirement)).map(([, level]) =>
    EDUCATION_LEVEL_ORDER.indexOf(level),
  )
  return ranks.length === 0 ? null : (EDUCATION_LEVEL_ORDER[Math.min(...ranks)] ?? null)
}

export function evaluateEducation(
  requirement: string | null | undefined,
  level: EducationLevel | undefined,
): CriterionResult {
  if (!requirement?.trim()) return CriterionResult.MET
  const minimum = minimumEducationLevel(requirement)
  if (minimum === null || level === undefined) return CriterionResult.UNKNOWN
  return EDUCATION_LEVEL_ORDER.indexOf(level) >= EDUCATION_LEVEL_ORDER.indexOf(minimum)
    ? CriterionResult.MET
    : CriterionResult.NOT_MET
}
