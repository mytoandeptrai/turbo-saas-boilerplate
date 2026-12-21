import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpOrder } from '@workspace/database'
import { In } from 'typeorm'

import { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import { toSkipTake } from '@/shared-kernel/application/pagination'

import type {
  PurchaseOrderFilter,
  PurchaseOrderRepository,
} from '@/modules/commerce/application/ports/purchase-order.repository.port'
import type { OrderLine } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import type { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'
import type { JsonValue } from '@workspace/database'

@Injectable()
export class PurchaseOrderRepositoryImpl implements PurchaseOrderRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #orders() {
    return this.txHost.tx.getRepository(MpOrder)
  }

  async findById(id: string): Promise<PurchaseOrder | null> {
    const row = await this.#orders.findOneBy({ id })
    return row ? this.#toDomain(row) : null
  }

  async findByIds(ids: string[]): Promise<PurchaseOrder[]> {
    if (ids.length === 0) return []
    const rows = await this.#orders.findBy({ id: In(ids) })
    const byId = new Map(rows.map((row) => [row.id, row]))
    return ids.flatMap((id) => {
      const row = byId.get(id)
      return row ? [this.#toDomain(row)] : []
    })
  }

  async listPage(filter: PurchaseOrderFilter, request: PageRequest): Promise<Page<PurchaseOrder>> {
    const [rows, total] = await this.#orders.findAndCount({
      where: { businessId: filter.businessId, payer: filter.payer, status: filter.status },
      // The id breaks ties so pages never overlap
      order: { createdAt: 'DESC', id: 'ASC' },
      ...toSkipTake(request),
    })
    return { items: rows.map((row) => this.#toDomain(row)), total }
  }

  async createMany(orders: PurchaseOrder[]): Promise<void> {
    await this.txHost.withTransaction(async () => {
      for (const order of orders) {
        const { items, createdAt: _createdAt, updatedAt: _updatedAt, ...data } = order.toProps()
        await this.#orders.insert({ ...data, items: items as unknown as JsonValue })
      }
    })
  }

  async saveTransition(order: PurchaseOrder): Promise<boolean> {
    const { status, txHash } = order.toProps()
    const result = await this.#orders.update(
      { id: order.id, status: order.persistedStatus ?? undefined },
      { status, txHash },
    )
    return (result.affected ?? 0) > 0
  }

  #toDomain(row: MpOrder): PurchaseOrder {
    return PurchaseOrder.reconstitute({
      id: row.id,
      orderNo: row.orderNo,
      businessId: row.businessId,
      payer: row.payer,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      shippingAddress: row.shippingAddress,
      status: row.status as PurchaseOrderStatus,
      items: row.items as unknown as OrderLine[],
      total: row.total,
      txHash: row.txHash,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    })
  }
}
