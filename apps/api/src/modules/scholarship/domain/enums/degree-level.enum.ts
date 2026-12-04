export const DegreeLevel = {
  BACHELOR: 'BACHELOR',
  MASTER: 'MASTER',
  PHD: 'PHD',
  NON_DEGREE: 'NON_DEGREE',
} as const

export type DegreeLevel = (typeof DegreeLevel)[keyof typeof DegreeLevel]
