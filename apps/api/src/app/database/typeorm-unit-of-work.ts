import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

/** Repositories read their EntityManager from the same TransactionHost, so they join the transaction */
@Injectable()
export class TypeOrmUnitOfWork implements UnitOfWork {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.txHost.withTransaction(work)
  }
}
