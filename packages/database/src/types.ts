import type {
  Account,
  Article,
  AuditLog,
  Job,
  LoginLog,
  Order,
  Session,
  Todo,
  User,
  Verification,
} from './entities'

/**
 * User preferences stored in users.preferences JSONB
 */
export interface UserPreferences {
  theme?: 'light' | 'dark' | 'system'
  lang?: string
  timezone?: string
  notifications?: boolean
}

/**
 * Authentication provider types (Better Auth compatible)
 */
export type AuthProvider = 'email' | 'google' | 'github' | 'phone' | 'saml' | 'oidc'

/** Column values accepted on insert: everything optional, relations left out */
type Insert<T, Relations extends keyof T = never> = Partial<Omit<T, Relations>>

/** Application-facing aliases over the TypeORM entities */
export type UserDatabase = User
export type InsertUserDatabase = Insert<User, 'accounts' | 'sessions' | 'loginLogs'>

export type AccountDatabase = Account
export type InsertAccountDatabase = Insert<Account, 'user'>

export type SessionDatabase = Session
export type InsertSessionDatabase = Insert<Session, 'user'>

export type VerificationTokenDatabase = Verification
export type InsertVerificationTokenDatabase = Insert<Verification>

export type LoginLogDatabase = LoginLog
export type InsertLoginLogDatabase = Insert<LoginLog, 'user'>

export type InsertTodo = Insert<Todo>

export type ArticleDatabase = Article
export type InsertArticleDatabase = Insert<Article>

export type OrderDatabase = Order
export type InsertOrderDatabase = Insert<Order>

export type JobDatabase = Job
export type InsertJobDatabase = Insert<Job>

export type InsertAuditLog = Insert<AuditLog>
