import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpSaTransaction } from '@workspace/database'
import { IsNull } from 'typeorm'

import type {
  SaTransactionRepository,
  UnknownIncomingFilter,
} from '@/modules/ledger/application/ports/sa-transaction.repository.port'
import type { Page } from '@/modules/ledger/application/ports/transaction.repository.port'
import type { SignetSaTransaction } from '@/shared-kernel/application/ports/signet-client.port'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

@Injectable()
export class SaTransactionRepositoryImpl implements SaTransactionRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #transfers() {
    return this.txHost.tx.getRepository(MpSaTransaction)
  }

  async upsert(businessId: string, items: SignetSaTransaction[]): Promise<void> {
    if (items.length === 0) return
    await this.#transfers
      .createQueryBuilder()
      .insert()
      .values(
        items.map((item) => ({
          businessId,
          saAddress: item.saAddress,
          txHash: item.txHash,
          logIndex: item.logIndex,
          fromAddress: item.from,
          amount: item.amount,
          asset: item.asset,
          blockNumber: item.blockNumber,
          blockTimestamp: new Date(item.blockTimestamp),
        })),
      )
      .orIgnore()
      .execute()
  }

  async reconcile(businessId: string, missingBefore: Date): Promise<void> {
    await this.txHost.withTransaction(async () => {
      const { tx } = this.txHost
      await tx.query(
        `
        UPDATE mp_sa_transactions AS transfer
        SET matched_transaction_id = sale.id
        FROM mp_transactions AS sale
        WHERE transfer.business_id = $1
          AND transfer.matched_transaction_id IS NULL
          AND sale.business_id = transfer.business_id
          AND sale.status = 'settled'
          AND sale.tx_hash = transfer.tx_hash
          AND LOWER(sale.pay_to) = LOWER(transfer.sa_address)`,
        [businessId],
      )
      await tx.query(
        `
        UPDATE mp_transactions AS sale
        SET reconcile_status = CASE
          WHEN EXISTS (
            SELECT 1 FROM mp_sa_transactions AS transfer
            WHERE transfer.matched_transaction_id = sale.id
          ) THEN 'matched'
          WHEN sale.created_at < $2 THEN 'missing_onchain'
          ELSE 'pending'
        END
        WHERE sale.business_id = $1 AND sale.reconcile_status IS NOT NULL`,
        [businessId, missingBefore],
      )
    })
  }

  async listUnknown(
    filter: UnknownIncomingFilter,
  ): Promise<Page<MpSaTransaction> & { amount: bigint }> {
    const where = {
      businessId: filter.businessId,
      matchedTransactionId: IsNull(),
      saAddress: filter.payTo,
    }
    const [items, total] = await this.#transfers.findAndCount({
      where,
      order: { blockTimestamp: 'DESC', id: 'ASC' },
      skip: (filter.page - 1) * filter.pageSize,
      take: filter.pageSize,
    })
    const sum = this.#transfers
      .createQueryBuilder('transfer')
      .select('COALESCE(SUM(transfer.amount), 0)', 'amount')
      .where('transfer.businessId = :businessId', { businessId: filter.businessId })
      .andWhere('transfer.matchedTransactionId IS NULL')
    if (filter.payTo) sum.andWhere('transfer.saAddress = :payTo', { payTo: filter.payTo })
    const row = await sum.getRawOne<{ amount: string }>()
    return { items, total, amount: BigInt(row?.amount ?? 0) }
  }
}
