import { AuthIdentity } from '@/modules/auth/domain/aggregates/auth-identity.aggregate'
import { AuthSession } from '@/modules/auth/domain/entities/auth-session.entity'
/**
 * Domain object fixtures for unit tests
 *
 * Provides standard domain object builders using factory methods or reconstitute,
 * avoiding test-specific constructors.
 */
import { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

import type { Scholarship } from '@/modules/scholarship/domain/models/scholarship'
import type { UniversityProgram } from '@/modules/scholarship/domain/models/university-program'

// ============================================================
// Auth fixtures
// ============================================================

export const AuthFixtures = {
  emailIdentity(overrides?: {
    id?: string
    userId?: string
    email?: string
    passwordHash?: string
  }): AuthIdentity {
    return AuthIdentity.createEmailIdentity(
      overrides?.id ?? 'identity-id-1',
      overrides?.userId ?? 'user-id-1',
      overrides?.email ?? 'test@example.com',
      overrides?.passwordHash ?? 'hashed-password',
    )
  },

  oauthIdentity(
    provider: 'google' | 'github',
    overrides?: { id?: string; userId?: string; accountId?: string },
  ): AuthIdentity {
    return AuthIdentity.createOAuthIdentity(
      overrides?.id ?? 'oauth-identity-id-1',
      overrides?.userId ?? 'user-id-1',
      provider,
      overrides?.accountId ?? 'oauth-account-123',
    )
  },

  /**
   * AuthIdentity with no password (e.g. OAuth user that has no email/password)
   * Uses reconstitute to bypass the factory method constraints.
   */
  identityWithNoPassword(overrides?: { id?: string; userId?: string }): AuthIdentity {
    const now = new Date()
    return AuthIdentity.reconstitute(
      overrides?.id ?? 'identity-id-no-pw',
      overrides?.userId ?? 'user-id-1',
      'email',
      'test@example.com',
      null, // no password
      null,
      null,
      null,
      null,
      null,
      now,
      now,
    )
  },

  session(overrides?: {
    id?: string
    userId?: string
    token?: string
    expiresAt?: Date
  }): AuthSession {
    return AuthSession.create(
      overrides?.id ?? 'session-id-1',
      overrides?.userId ?? 'user-id-1',
      overrides?.token ?? 'refresh-token-abc',
      overrides?.expiresAt ?? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    )
  },

  expiredSession(overrides?: { id?: string; userId?: string }): AuthSession {
    return AuthSession.reconstitute(
      overrides?.id ?? 'session-id-expired',
      overrides?.userId ?? 'user-id-1',
      'refresh-token-expired',
      new Date(Date.now() - 1000), // already expired
      null,
      null,
      new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    )
  },
}

// ============================================================
// User fixtures
// ============================================================

export const UserFixtures = {
  user(overrides?: Partial<{ id: string; name: string; email: string; role: 'ADMIN' | 'USER' }>) {
    return {
      id: overrides?.id ?? 'user-id-1',
      name: overrides?.name ?? 'Test User',
      displayName: null,
      email: overrides?.email ?? 'test@example.com',
      emailVerified: false,
      image: null,
      role: overrides?.role ?? 'USER',
      banned: false,
      banReason: null,
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    }
  },

  admin(overrides?: Partial<{ id: string; email: string }>) {
    return UserFixtures.user({ ...overrides, role: 'ADMIN' })
  },
}

// ============================================================
// Scholarship fixtures
// ============================================================

export const ScholarshipFixtures = {
  scholarship(overrides?: Partial<Scholarship>): Scholarship {
    return {
      id: 'scholarship-id-1',
      slug: 'taiwan-moe-scholarship',
      title: 'Taiwan MOE Scholarship',
      provider: 'GOVERNMENT',
      countryCode: 'TW',
      description: null,
      fundingType: 'FULL_RIDE',
      currency: 'TWD',
      degreeLevels: ['BACHELOR', 'MASTER', 'PHD'],
      fieldsOfStudy: [],
      applicationGuide: null,
      coverage: {
        coversTuition: true,
        tuitionCoveragePercent: 100,
        annualTuitionWaiverCap: null,
        coversAccommodation: false,
        monthlyStipendAmount: 20_000,
        monthlyStipendByDegree: {},
        coversHealthInsurance: false,
        coversAirfare: false,
      },
      applicationStart: new Date('2027-02-01T00:00:00.000Z'),
      deadline: new Date('2027-03-31T00:00:00.000Z'),
      intakeYear: 2027,
      intakeSemester: 'FALL',
      requiresNomination: false,
      eligibility: EligibilityThresholds.create({ minGpa: 3, gpaScale: 4, minIelts: 6 }),
      sourceUrl: 'https://example.org/taiwan-moe',
      sourceHash: 'a'.repeat(64),
      lastCrawledAt: new Date('2027-01-01T00:00:00.000Z'),
      ...overrides,
    }
  },

  program(overrides?: Partial<UniversityProgram>): UniversityProgram {
    return {
      id: 'program-id-1',
      slug: 'ntu-msc-computer-science',
      universityName: 'National Taiwan University',
      countryCode: 'TW',
      city: 'Taipei',
      programName: 'MSc Computer Science',
      degreeLevel: 'MASTER',
      fieldOfStudy: 'IT',
      durationMonths: 24,
      annualTuition: 100_000,
      tuitionCurrency: 'TWD',
      estimatedAnnualLivingCost: 180_000,
      livingCostCurrency: 'TWD',
      eligibility: EligibilityThresholds.create({ minGpa: 3, gpaScale: 4, minIelts: 6.5 }),
      ...overrides,
    }
  },
}
