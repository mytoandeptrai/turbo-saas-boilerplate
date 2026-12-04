/**
 * Mock factories for unit tests
 *
 * Each function returns typed mock instances via createMock&lt;T>(),
 * suitable for direct instantiation: new SomeService(...createAuthMocks())
 */
import { createMock } from '@golevelup/ts-vitest'

import type { DomainEventPublisher } from '@/app/events/domain-event-publisher'
import type { AuthIdentityRepository } from '@/modules/auth/application/ports/auth-identity.repository.port'
import type { AuthSessionRepository } from '@/modules/auth/application/ports/auth-session.repository.port'
import type { LoginLogRepository } from '@/modules/auth/application/ports/login-log.repository.port'
import type { PasswordHasher } from '@/modules/auth/application/ports/password-hasher.port'
import type { UserRoleRepository } from '@/modules/auth/application/ports/user-role.repository.port'
import type { UserRepository } from '@/modules/auth/application/ports/user.repository.port'
import type { IdentityRepository } from '@/modules/identity/application/ports/user.repository.port'
import type { JobRepository } from '@/modules/order/application/ports/job.repository.port'
import type { OrderRepository } from '@/modules/order/application/ports/order.repository.port'
import type { CrawlerLogRepository } from '@/modules/scholarship/application/ports/crawler-log.repository.port'
import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'
import type { ILlmExtractor } from '@/modules/scholarship/application/ports/llm-extractor.port'
import type { PageFetcher } from '@/modules/scholarship/application/ports/page-fetcher.port'
import type { ScholarshipRepository } from '@/modules/scholarship/application/ports/scholarship.repository.port'
import type { SourceCatalog } from '@/modules/scholarship/application/ports/source-catalog.port'
import type { UniversityProgramRepository } from '@/modules/scholarship/application/ports/university-program.repository.port'
import type { CachePort } from '@/shared-kernel/application/ports/cache.port'
import type { ConfigService } from '@nestjs/config'
import type { JwtService } from '@nestjs/jwt'

export function createAuthMocks() {
  return {
    authIdentityRepo: createMock<AuthIdentityRepository>(),
    authSessionRepo: createMock<AuthSessionRepository>(),
    passwordHasher: createMock<PasswordHasher>(),
    userRoleRepo: createMock<UserRoleRepository>(),
    userRepo: createMock<UserRepository>(),
    jwtService: createMock<JwtService>(),
    configService: createMock<ConfigService>(),
    eventPublisher: createMock<DomainEventPublisher>(),
    loginLogRepo: createMock<LoginLogRepository>(),
  }
}

export function createOAuthMocks() {
  return {
    authIdentityRepo: createMock<AuthIdentityRepository>(),
    authSessionRepo: createMock<AuthSessionRepository>(),
    userRoleRepo: createMock<UserRoleRepository>(),
    userRepo: createMock<UserRepository>(),
    jwtService: createMock<JwtService>(),
    configService: createMock<ConfigService>(),
    eventPublisher: createMock<DomainEventPublisher>(),
  }
}

export function createOrderMocks() {
  return {
    orderRepository: createMock<OrderRepository>(),
    jobRepository: createMock<JobRepository>(),
    cache: createMock<CachePort>(),
    domainEventPublisher: createMock<DomainEventPublisher>(),
  }
}

export function createUserMocks() {
  return {
    userRepository: createMock<IdentityRepository>(),
    eventPublisher: createMock<DomainEventPublisher>(),
  }
}

export function createScholarshipMocks() {
  return {
    scholarshipRepository: createMock<ScholarshipRepository>(),
    programRepository: createMock<UniversityProgramRepository>(),
    crawlerLogRepository: createMock<CrawlerLogRepository>(),
    exchangeRateProvider: createMock<ExchangeRateProvider>(),
    llmExtractor: createMock<ILlmExtractor>(),
    pageFetcher: createMock<PageFetcher>(),
    sourceCatalog: createMock<SourceCatalog>(),
  }
}
