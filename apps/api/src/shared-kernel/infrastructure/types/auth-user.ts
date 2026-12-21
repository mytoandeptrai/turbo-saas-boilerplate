/** The authenticated principal attached to the request by the global JWT guard */
export interface AuthUser {
  id: string
  email: string
  roles: string[]
}

export const isAdmin = (user: AuthUser): boolean => user.roles.includes('ADMIN')
