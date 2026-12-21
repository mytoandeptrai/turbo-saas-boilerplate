import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Session } from '@workspace/database'
import { LessThan, MoreThan } from 'typeorm'

import { AuthSession } from '@/modules/auth/domain/entities/auth-session.entity'

import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { AuthSessionRepository } from '@/modules/auth/application/ports/auth-session.repository.port'
import type { SessionDatabase } from '@workspace/database'

/**
 * TypeORM AuthSession Repository implementation
 *
 * Manages persistence of user sessions (refresh tokens).
 * Adapts the better-auth schema.
 */
@Injectable()
export class AuthSessionRepositoryImpl implements AuthSessionRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get sessions() {
    return this.txHost.tx.getRepository(Session)
  }

  async save(session: AuthSession): Promise<void> {
    const existing = await this.findById(session.id)

    if (existing) {
      await this.sessions.update({ id: session.id }, { expiresAt: session.expiresAt })
      return
    }

    await this.sessions.insert({
      id: session.id,
      userId: session.userId,
      token: session.token,
      expiresAt: session.expiresAt,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      createdAt: session.createdAt,
    })
  }

  async findById(id: string): Promise<AuthSession | null> {
    const result = await this.sessions.findOneBy({ id })
    return result ? this.toDomain(result) : null
  }

  async findByToken(token: string): Promise<AuthSession | null> {
    const result = await this.sessions.findOneBy({ token })
    return result ? this.toDomain(result) : null
  }

  async findActiveByUserId(userId: string): Promise<AuthSession[]> {
    const now = new Date()
    const results = await this.sessions.findBy({ userId, expiresAt: MoreThan(now) })
    return results.map((record) => this.toDomain(record))
  }

  async findAllByUserId(userId: string): Promise<AuthSession[]> {
    const results = await this.sessions.findBy({ userId })
    return results.map((record) => this.toDomain(record))
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.sessions.delete({ id })
    return (result.affected ?? 0) > 0
  }

  async deleteAllByUserId(userId: string): Promise<number> {
    const result = await this.sessions.delete({ userId })
    return result.affected ?? 0
  }

  async deleteExpired(): Promise<number> {
    const result = await this.sessions.delete({ expiresAt: LessThan(new Date()) })
    return result.affected ?? 0
  }

  private toDomain(record: SessionDatabase): AuthSession {
    return AuthSession.reconstitute(
      record.id,
      record.userId,
      record.token,
      record.expiresAt,
      record.ipAddress ?? null,
      record.userAgent ?? null,
      record.createdAt,
    )
  }
}
