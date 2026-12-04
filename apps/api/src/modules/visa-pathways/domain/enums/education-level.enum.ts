/** Highest completed education, lowest first. */
export const EducationLevel = {
  HIGH_SCHOOL: 'HIGH_SCHOOL',
  VOCATIONAL: 'VOCATIONAL',
  BACHELOR: 'BACHELOR',
  MASTER: 'MASTER',
  PHD: 'PHD',
} as const

export type EducationLevel = (typeof EducationLevel)[keyof typeof EducationLevel]

export const EDUCATION_LEVEL_ORDER: readonly EducationLevel[] = [
  EducationLevel.HIGH_SCHOOL,
  EducationLevel.VOCATIONAL,
  EducationLevel.BACHELOR,
  EducationLevel.MASTER,
  EducationLevel.PHD,
]
