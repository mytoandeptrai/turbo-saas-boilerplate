export const ScholarshipProvider = {
  GOVERNMENT: 'GOVERNMENT',
  UNIVERSITY: 'UNIVERSITY',
  NGO: 'NGO',
  PRIVATE: 'PRIVATE',
} as const

export type ScholarshipProvider = (typeof ScholarshipProvider)[keyof typeof ScholarshipProvider]
