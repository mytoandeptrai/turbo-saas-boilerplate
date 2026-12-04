export const VisaPathwayStatus = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
  UPCOMING: 'UPCOMING',
  BALLOT_SYSTEM: 'BALLOT_SYSTEM',
} as const

export type VisaPathwayStatus = (typeof VisaPathwayStatus)[keyof typeof VisaPathwayStatus]
