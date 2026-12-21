import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'

/** Repositories read their client from the same TransactionHost, so they join the transaction */
@Injectable()
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.txHost.withTransaction(work)
  }
}
