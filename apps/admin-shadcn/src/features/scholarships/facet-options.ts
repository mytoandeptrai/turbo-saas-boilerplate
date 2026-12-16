import {
  countryName,
  DEGREE_LABELS,
  DESTINATION_CODES,
  FIELD_LABELS,
} from '@/features/scholarships/format'

import type { DegreeLevel, FieldOfStudy } from '@/features/scholarships/format'

export const COUNTRY_OPTIONS = DESTINATION_CODES.map((code) => ({
  value: code,
  label: countryName(code),
}))
export const DEGREE_OPTIONS = (Object.keys(DEGREE_LABELS) as DegreeLevel[]).map((value) => ({
  value,
  label: DEGREE_LABELS[value],
}))
export const FIELD_OPTIONS = (Object.keys(FIELD_LABELS) as FieldOfStudy[]).map((value) => ({
  value,
  label: FIELD_LABELS[value],
}))
