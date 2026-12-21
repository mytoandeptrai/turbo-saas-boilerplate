import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { AuditLog } from '@workspace/database'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  AuditLogData,
  AuditLogListQuery,
  AuditLogListResult,
  AuditLogRecord,
  AuditLogRepository,
} from '@/modules/audit-log/application/ports/audit-log.repository.port'
import type { JsonValue } from '@workspace/database'
import type { FindOptionsWhere } from 'typeorm'

@Injectable()
export class AuditLogRepositoryImpl implements AuditLogRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get auditLogs() {
    return this.txHost.tx.getRepository(AuditLog)
  }

  async create(data: AuditLogData): Promise<void> {
    await this.auditLogs.insert({
      action: data.action,
      actorId: data.actorId ?? null,
      actorEmail: data.actorEmail ?? null,
      actorName: data.actorName ?? null,
      resourceType: data.resourceType ?? null,
      resourceId: data.resourceId ?? null,
      before:
        (data.before as JsonValue | undefined) ?? null,
      after:
        (data.after as JsonValue | undefined) ?? null,
      detail:
        (data.detail as JsonValue | undefined) ?? null,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      requestId: data.requestId ?? null,
      occurredAt: data.occurredAt ?? null,
    })
  }

  async findAll(query: AuditLogListQuery): Promise<AuditLogListResult> {
    const { page, pageSize, actorId, action } = query

    const where: FindOptionsWhere<AuditLog> = {}
    if (actorId) where.actorId = actorId
    if (action) where.action = action

    const [rows, total] = await this.auditLogs.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      take: pageSize,
      skip: (page - 1) * pageSize,
    })

    const data: AuditLogRecord[] = rows.map((row) => ({
      id: row.id,
      action: row.action,
      actorId: row.actorId,
      actorEmail: row.actorEmail,
      actorName: row.actorName,
      resourceType: row.resourceType,
      resourceId: row.resourceId,
      before: row.before,
      after: row.after,
      detail: row.detail,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      requestId: row.requestId,
      occurredAt: row.occurredAt,
      createdAt: row.createdAt,
    }))

    return { data, total }
  }
}
