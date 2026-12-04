export const ApplicationStatus = {
  OPEN: 'OPEN',
  APPROACHING_DEADLINE: 'APPROACHING_DEADLINE',
  CLOSED: 'CLOSED',
} as const

export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus]
