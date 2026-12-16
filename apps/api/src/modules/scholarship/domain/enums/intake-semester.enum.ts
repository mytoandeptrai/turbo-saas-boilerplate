export const IntakeSemester = {
  FALL: 'FALL',
  SPRING: 'SPRING',
} as const

export type IntakeSemester = (typeof IntakeSemester)[keyof typeof IntakeSemester]
