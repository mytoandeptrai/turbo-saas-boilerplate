import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { User } from '@workspace/database'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { UserRoleRepository } from '@/modules/auth/application/ports/user-role.repository.port'
import type { RoleType } from '@/shared-kernel/domain/value-objects/role.vo'

/**
 * TypeORM UserRole Repository implementation
 *
 * Single-role management (adapts better-auth users.role field)
 */
@Injectable()
export class UserRoleRepositoryImpl implements UserRoleRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get users() {
    return this.txHost.tx.getRepository(User)
  }

  async setRole(userId: string, role: RoleType): Promise<void> {
    await this.users.update({ id: userId }, { role })
  }

  async getRole(userId: string): Promise<RoleType | null> {
    const result = await this.users.findOne({
      where: { id: userId },
      select: { id: true, role: true },
    })

    return result?.role ?? null
  }

  async hasRole(userId: string, role: RoleType): Promise<boolean> {
    const userRole = await this.getRole(userId)
    return userRole === role
  }

  async getUserIdsByRole(role: RoleType): Promise<string[]> {
    const results = await this.users.find({
      where: { role },
      select: { id: true },
    })

    return results.map((r) => r.id)
  }
}
