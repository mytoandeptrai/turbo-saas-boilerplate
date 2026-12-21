import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Account } from '@workspace/database'

import { AuthIdentity } from '@/modules/auth/domain/aggregates/auth-identity.aggregate'

import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { AuthIdentityRepository } from '@/modules/auth/application/ports/auth-identity.repository.port'
import type { AuthProvider } from '@/modules/auth/domain/value-objects/auth-provider'
import type { AccountDatabase } from '@workspace/database'

/**
 * TypeORM AuthIdentity Repository implementation
 *
 * Manages persistence of multi-provider auth identities.
 * Adapts the better-auth accounts table.
 */
@Injectable()
export class AuthIdentityRepositoryImpl implements AuthIdentityRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get accounts() {
    return this.txHost.tx.getRepository(Account)
  }

  async save(identity: AuthIdentity): Promise<void> {
    const data = {
      id: identity.id,
      userId: identity.userId,
      providerId: identity.providerId,
      accountId: identity.accountId,
      password: identity.password,
      accessToken: identity.accessToken,
      refreshToken: identity.refreshToken,
      accessTokenExpiresAt: identity.accessTokenExpiresAt,
      refreshTokenExpiresAt: identity.refreshTokenExpiresAt,
      scope: identity.scope,
      updatedAt: identity.updatedAt,
    }

    const existing = await this.findById(identity.id)

    if (existing) {
      await this.accounts.update({ id: identity.id }, data)
      return
    }

    await this.accounts.insert({ ...data, createdAt: identity.createdAt })
  }

  async findById(id: string): Promise<AuthIdentity | null> {
    const result = await this.accounts.findOneBy({ id })
    return result ? this.toDomain(result) : null
  }

  async findByUserId(userId: string): Promise<AuthIdentity[]> {
    const results = await this.accounts.findBy({ userId })
    return results.map((record) => this.toDomain(record))
  }

  async findByUserIdAndProvider(
    userId: string,
    provider: AuthProvider,
  ): Promise<AuthIdentity | null> {
    const result = await this.accounts.findOneBy({ userId, providerId: provider })
    return result ? this.toDomain(result) : null
  }

  async findByProviderAndIdentifier(
    provider: AuthProvider,
    accountId: string,
  ): Promise<AuthIdentity | null> {
    const result = await this.accounts.findOneBy({
      providerId: provider,
      accountId: accountId.toLowerCase(),
    })
    return result ? this.toDomain(result) : null
  }

  async findByIdentifier(accountId: string): Promise<AuthIdentity | null> {
    const result = await this.accounts.findOneBy({ accountId: accountId.toLowerCase() })
    return result ? this.toDomain(result) : null
  }

  async existsByIdentifier(accountId: string): Promise<boolean> {
    return this.accounts.existsBy({ accountId: accountId.toLowerCase() })
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.accounts.delete({ id })
    return (result.affected ?? 0) > 0
  }

  async deleteByUserId(userId: string): Promise<number> {
    const result = await this.accounts.delete({ userId })
    return result.affected ?? 0
  }

  private toDomain(record: AccountDatabase): AuthIdentity {
    return AuthIdentity.reconstitute(
      record.id,
      record.userId,
      record.providerId as AuthProvider,
      record.accountId,
      record.password,
      record.accessToken,
      record.refreshToken,
      record.accessTokenExpiresAt,
      record.refreshTokenExpiresAt,
      record.scope,
      record.createdAt,
      record.updatedAt,
    )
  }
}
