import { randomUUID } from 'node:crypto'

import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { LoginLog } from '@workspace/database'
import { ILike } from 'typeorm'

import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  LoginLogEntry,
  LoginLogRecord,
  LoginLogQueryParams,
  LoginLogRepository,
} from '@/modules/auth/application/ports/login-log.repository.port'
import type { LoginStatus } from '@workspace/database'
import type { FindOptionsWhere } from 'typeorm'

@Injectable()
export class LoginLogRepositoryImpl implements LoginLogRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get loginLogs() {
    return this.txHost.tx.getRepository(LoginLog)
  }

  async create(entry: LoginLogEntry): Promise<void> {
    await this.loginLogs.insert({
      id: randomUUID(),
      userId: entry.userId ?? null,
      email: entry.email,
      status: entry.status as LoginStatus,
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
      failReason: entry.failReason ?? null,
    })
  }

  async findAll(params: LoginLogQueryParams): Promise<{ data: LoginLogRecord[]; total: number }> {
    const { page, pageSize, email, status } = params
    const offset = (page - 1) * pageSize

    const where: FindOptionsWhere<LoginLog> = {}
    if (email) {
      where.email = ILike(`%${escapeLike(email)}%`)
    }
    if (status) {
      where.status = status as LoginStatus
    }

    const [rows, total] = await this.loginLogs.findAndCount({
      where,
      order: { createdAt: 'ASC' },
      take: pageSize,
      skip: offset,
    })

    return {
      data: rows as LoginLogRecord[],
      total,
    }
  }
}
