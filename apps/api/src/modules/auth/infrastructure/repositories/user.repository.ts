import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { User } from '@workspace/database'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  User as AuthUser,
  UserRepository,
  CreateUserData,
} from '@/modules/auth/application/ports/user.repository.port'
import type { UserDatabase } from '@workspace/database'

/**
 * TypeORM User Repository implementation
 *
 * Manages persistence of core user data.
 * Adapts to the better-auth schema.
 */
@Injectable()
export class UserRepositoryImpl implements UserRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get users() {
    return this.txHost.tx.getRepository(User)
  }

  async create(data: CreateUserData): Promise<AuthUser> {
    await this.users.insert({
      id: data.id,
      name: data.name,
      email: data.email,
      username: data.email.split('@')[0] ?? data.email,
      displayUsername: data.name,
      role: data.role ?? 'USER',
      emailVerified: false,
      banned: false,
    })

    return this.toEntity(await this.users.findOneByOrFail({ id: data.id }))
  }

  async findById(id: string): Promise<AuthUser | null> {
    const result = await this.users.findOneBy({ id })
    return result ? this.toEntity(result) : null
  }

  async exists(id: string): Promise<boolean> {
    return this.users.existsBy({ id })
  }

  async existsAndActive(id: string): Promise<boolean> {
    return this.users.existsBy({ id, banned: false })
  }

  private toEntity(record: UserDatabase): AuthUser {
    return {
      id: record.id,
      name: record.name,
      email: record.email,
      emailVerified: record.emailVerified,
      image: record.image,
      role: record.role,
      banned: record.banned ?? false,
      banReason: record.banReason,
      banExpires: record.banExpires,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    }
  }
}
