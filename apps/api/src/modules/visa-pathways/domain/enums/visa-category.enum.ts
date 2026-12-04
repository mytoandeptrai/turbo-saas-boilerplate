export const VisaCategory = {
  WORKING_HOLIDAY: 'WORKING_HOLIDAY',
  SKILLED_WORKER: 'SKILLED_WORKER',
  JOB_SEEKER: 'JOB_SEEKER',
  INVESTMENT: 'INVESTMENT',
  GRADUATE_WORK: 'GRADUATE_WORK',
} as const

export type VisaCategory = (typeof VisaCategory)[keyof typeof VisaCategory]
