import { Inject, Injectable } from '@nestjs/common'

import { TRANSACTION_REPOSITORY } from '@/modules/ledger/application/ports/transaction.repository.port'

import type { TransactionRepository } from '@/modules/ledger/application/ports/transaction.repository.port'
import type {
  MarketActivity,
  ProductActivity,
  RecentCall,
  SalesStatsPort,
} from '@/shared-kernel/application/ports/sales-stats.port'

/** Usage figures derived from the ledger, published to the catalog */
@Injectable()
export class SalesStatsService implements SalesStatsPort {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
  ) {}

  productActivity(productIds: string[], from: Date): Promise<ProductActivity[]> {
    return this.transactions.productActivity(productIds, from)
  }

  productDailyCalls(productIds: string[], from: Date) {
    return this.transactions.productDailyCalls(productIds, from)
  }

  settledCounts(productIds: string[], from: Date): Promise<Map<string, number>> {
    return this.transactions.settledCounts(productIds, from)
  }

  marketActivity(from: Date, kind?: string): Promise<MarketActivity> {
    return this.transactions.marketActivity(from, kind)
  }

  async listRecentCalls(filter: { productId?: string; limit: number }): Promise<RecentCall[]> {
    const calls = await this.transactions.listRecentCalls(filter)
    return calls.flatMap((call) =>
      call.product
        ? [
            {
              id: call.id,
              kind: call.kind,
              productSlug: call.product.slug,
              productName: call.product.name,
              payer: call.payer,
              amount: call.amount,
              creditsUsed: call.creditsUsed,
              cacheHit: call.cacheHit,
              txHash: call.txHash,
              createdAt: call.createdAt,
            },
          ]
        : [],
    )
  }
}
