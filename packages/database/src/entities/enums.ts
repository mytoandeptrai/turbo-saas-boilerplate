/** Mirrors the `user_role` PostgreSQL enum */
export const UserRole = {
  ADMIN: 'ADMIN',
  USER: 'USER',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

/** Mirrors the `login_status` PostgreSQL enum */
export const LoginStatus = {
  success: 'success',
  failed: 'failed',
} as const
export type LoginStatus = (typeof LoginStatus)[keyof typeof LoginStatus]
