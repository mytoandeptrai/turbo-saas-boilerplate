export {
  PrismaClient,
  Prisma,
  UserRole,
  LoginStatus,
  ScholarshipProvider,
  FundingType,
  IntakeSemester,
  DegreeLevel,
  FieldOfStudy,
  CrawlStatus,
  CrawlSource,
  LlmProvider,
  VisaCategory,
  VisaPathwayStatus,
} from '@prisma/client'
export type {
  User,
  Account,
  Session,
  Verification,
  LoginLog,
  AuditLog,
  Scholarship,
  UniversityProgram,
  ScholarshipProgramMapping,
  CrawlerLog,
  ExchangeRate,
  VisaPathway,
} from '@prisma/client'

export { createPrismaClient } from './client'
export type { CreatePrismaClientOptions } from './client'

export type {
  UserPreferences,
  AuthProvider,
  UserDatabase,
  InsertUserDatabase,
  AccountDatabase,
  InsertAccountDatabase,
  SessionDatabase,
  InsertSessionDatabase,
  VerificationTokenDatabase,
  InsertVerificationTokenDatabase,
  LoginLogDatabase,
  InsertLoginLogDatabase,
  InsertAuditLog,
  InsertScholarship,
  InsertUniversityProgram,
  InsertCrawlerLog,
  InsertVisaPathway,
} from './types'
