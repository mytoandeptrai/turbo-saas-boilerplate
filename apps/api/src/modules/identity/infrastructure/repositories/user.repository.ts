import { randomUUID } from 'node:crypto'

import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Account, User } from '@workspace/database'
import { ILike, MoreThanOrEqual } from 'typeorm'

import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'
import * as bcrypt from 'bcrypt'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  CreateUserData,
  UpdateUserData,
  UserInfo,
  UserListQuery,
  UserListResult,
  IdentityRepository,
  UserSummary,
} from '@/modules/identity/application/ports/user.repository.port'
import type { UserDatabase } from '@workspace/database'
import type { FindOptionsWhere } from 'typeorm'

const BCRYPT_ROUNDS = 12

/**
 * TypeORM User Management Repository implementation
 *
 * users: core user entity (identity + extended fields)
 * accounts: authentication credentials
 */
@Injectable()
export class UserRepositoryImpl implements IdentityRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get users() {
    return this.txHost.tx.getRepository(User)
  }

  async findAll(query: UserListQuery): Promise<UserListResult> {
    const { page, pageSize, search, role, banned } = query

    const filters: FindOptionsWhere<User> = {}

    if (banned !== undefined) {
      filters.banned = banned
    }

    if (role) {
      filters.role = role
    }

    // Search matches the name OR the email; the other filters apply to both branches
    const pattern = search ? ILike(`%${escapeLike(search)}%`) : null
    const where = pattern
      ? [
          { ...filters, name: pattern },
          { ...filters, email: pattern },
        ]
      : filters

    const [usersData, total] = await this.users.findAndCount({
      where,
      take: pageSize,
      skip: (page - 1) * pageSize,
      order: { createdAt: 'ASC' },
    })

    return {
      data: usersData.map((user) => this.toUserInfo(user)),
      total,
    }
  }

  async findById(id: string): Promise<UserInfo | null> {
    const result = await this.users.findOneBy({ id })
    return result ? this.toUserInfo(result) : null
  }

  async findByEmail(email: string): Promise<UserInfo | null> {
    const result = await this.users.findOneBy({ email: email.toLowerCase() })
    return result ? this.toUserInfo(result) : null
  }

  async existsByEmail(email: string): Promise<boolean> {
    return this.users.existsBy({ email: email.toLowerCase() })
  }

  async create(data: CreateUserData): Promise<UserInfo> {
    const userId = randomUUID()
    const accountId = randomUUID()
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS)

    await this.txHost.withTransaction(async () => {
      await this.users.insert({
        id: userId,
        name: data.name,
        email: data.email.toLowerCase(),
        username: data.email.split('@')[0] ?? data.email,
        displayUsername: data.name,
        displayName: data.displayName ?? null,
        role: data.role ?? 'USER',
        emailVerified: false,
        banned: false,
      })

      await this.txHost.tx.getRepository(Account).insert({
        id: accountId,
        userId,
        providerId: 'email',
        accountId: data.email.toLowerCase(),
        password: passwordHash,
      })
    })

    return (await this.findById(userId))!
  }

  async update(id: string, data: UpdateUserData): Promise<UserInfo | null> {
    const existing = await this.findById(id)
    if (!existing) {
      return null
    }

    const updates: Partial<UserDatabase> = {}

    if (data.name !== undefined) updates.name = data.name
    if (data.displayName !== undefined) updates.displayName = data.displayName
    if (data.banned !== undefined) updates.banned = data.banned
    if (data.banReason !== undefined) updates.banReason = data.banReason
    if (data.role !== undefined) updates.role = data.role

    if (Object.keys(updates).length > 0) await this.users.update({ id }, updates)

    return this.findById(id)
  }

  async existsAndActive(id: string): Promise<boolean> {
    return this.users.existsBy({ id, banned: false })
  }

  async hardDelete(id: string): Promise<boolean> {
    const result = await this.users.delete({ id })
    return (result.affected ?? 0) > 0
  }

  async getSummary(): Promise<UserSummary> {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [total, active, adminCount, newToday] = await Promise.all([
      this.users.count(),
      this.users.countBy({ banned: false }),
      this.users.countBy({ role: 'ADMIN' }),
      this.users.countBy({ createdAt: MoreThanOrEqual(today) }),
    ])

    return { total, active, adminCount, newToday }
  }

  private toUserInfo(user: UserDatabase): UserInfo {
    return {
      id: user.id,
      name: user.name,
      displayName: user.displayName ?? null,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image ?? null,
      role: user.role,
      banned: user.banned ?? false,
      banReason: user.banReason,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }
}
