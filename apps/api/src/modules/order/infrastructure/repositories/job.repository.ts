import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { Job } from '@workspace/database'


import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type {
  Job as JobRecord,
  JobRepository,
  JobStatus,
} from '@/modules/order/application/ports/job.repository.port'
import type { JobDatabase, JsonValue } from '@workspace/database'

/**
 * Job Repository TypeORM implementation
 */
@Injectable()
export class JobRepositoryImpl implements JobRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  private get jobs() {
    return this.txHost.tx.getRepository(Job)
  }

  async findById(id: string): Promise<JobRecord | null> {
    const row = await this.jobs.findOneBy({ id })
    return row ? this.toDomain(row) : null
  }

  async create(job: Omit<JobRecord, 'createdAt' | 'updatedAt'>): Promise<JobRecord> {
    await this.jobs.insert({
      id: job.id,
      type: job.type,
      status: job.status,
      payload: job.payload as JsonValue,
      result: (job.result as JsonValue | null) ?? null,
      error: (job.error as JsonValue | null) ?? null,
    })

    return this.toDomain(await this.jobs.findOneByOrFail({ id: job.id }))
  }

  async updateStatus(
    id: string,
    status: JobStatus,
    result?: unknown,
    error?: { code: string; message: string },
  ): Promise<void> {
    await this.jobs.update(
      { id },
      {
        status,
        result: (result as JsonValue | undefined) ?? null,
        error: (error as JsonValue | undefined) ?? null,
      },
    )
  }

  private toDomain(row: JobDatabase): JobRecord {
    return {
      id: row.id,
      type: row.type,
      status: row.status as JobStatus,
      payload: row.payload as Record<string, unknown>,
      result: row.result ?? null,
      error: row.error as { code: string; message: string } | null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}
