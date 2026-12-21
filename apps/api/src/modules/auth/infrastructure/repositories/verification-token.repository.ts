import { randomUUID } from 'node:crypto'

import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Verification } from '@workspace/database'
import { LessThan } from 'typeorm'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  VerificationToken,
  VerificationTokenRepository,
} from '@/modules/auth/application/ports/verification-token.repository.port'
import type { VerificationTokenDatabase } from '@workspace/database'

/**
 * TypeORM VerificationToken Repository implementation
 *
 * Manages persistence of temporary verification tokens.
 * Adapts the better-auth verifications table.
 * Characteristic: only one valid token per identifier.
 */
@Injectable()
export class VerificationTokenRepositoryImpl implements VerificationTokenRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get verifications() {
    return this.txHost.tx.getRepository(Verification)
  }

  async create(data: {
    identifier: string
    value: string
    expiresAt: Date
  }): Promise<VerificationToken> {
    await this.deleteByIdentifier(data.identifier)

    const id = randomUUID()
    await this.verifications.insert({
      id,
      identifier: data.identifier.toLowerCase(),
      value: data.value,
      expiresAt: data.expiresAt,
    })

    return this.toEntity(await this.verifications.findOneByOrFail({ id }))
  }

  async findByValue(value: string): Promise<VerificationToken | null> {
    const result = await this.verifications.findOneBy({ value })
    return result ? this.toEntity(result) : null
  }

  async findByIdentifier(identifier: string): Promise<VerificationToken | null> {
    const result = await this.verifications.findOneBy({ identifier: identifier.toLowerCase() })
    return result ? this.toEntity(result) : null
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.verifications.delete({ id })
    return (result.affected ?? 0) > 0
  }

  async deleteByIdentifier(identifier: string): Promise<boolean> {
    const result = await this.verifications.delete({ identifier: identifier.toLowerCase() })
    return (result.affected ?? 0) > 0
  }

  async deleteExpired(): Promise<number> {
    const result = await this.verifications.delete({ expiresAt: LessThan(new Date()) })
    return result.affected ?? 0
  }

  async isValid(value: string): Promise<boolean> {
    const record = await this.findByValue(value)
    if (!record) {
      return false
    }
    return record.expiresAt > new Date()
  }

  private toEntity(record: VerificationTokenDatabase): VerificationToken {
    return {
      id: record.id,
      identifier: record.identifier,
      value: record.value,
      expiresAt: record.expiresAt,
      createdAt: record.createdAt,
    }
  }
}
