import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'

import type { PurchaseOrderRepository } from '@/modules/commerce/application/ports/purchase-order.repository.port'
import type { OrderLine } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import type { PurchaseOrderStatus } from '@/modules/commerce/domain/enums/purchase-order-status.enum'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpOrder, Prisma } from '@workspace/database'

@Injectable()
export class PurchaseOrderRepositoryImpl implements PurchaseOrderRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  async findById(id: string): Promise<PurchaseOrder | null> {
    const row = await this.txHost.tx.mpOrder.findUnique({ where: { id } })
    return row ? this.#toDomain(row) : null
  }

  async findByIds(ids: string[]): Promise<PurchaseOrder[]> {
    const rows = await this.txHost.tx.mpOrder.findMany({ where: { id: { in: ids } } })
    const byId = new Map(rows.map((row) => [row.id, row]))
    return ids.flatMap((id) => {
      const row = byId.get(id)
      return row ? [this.#toDomain(row)] : []
    })
  }

  async list(filter: { businessId?: string; payer?: string }): Promise<PurchaseOrder[]> {
    const rows = await this.txHost.tx.mpOrder.findMany({
      where: { businessId: filter.businessId, payer: filter.payer },
      orderBy: { createdAt: 'desc' },
    })
    return rows.map((row) => this.#toDomain(row))
  }

  async createMany(orders: PurchaseOrder[]): Promise<void> {
    await this.txHost.withTransaction(async () => {
      for (const order of orders) {
        const { items, createdAt: _createdAt, updatedAt: _updatedAt, ...data } = order.toProps()
        await this.txHost.tx.mpOrder.create({
          data: { ...data, items: items as unknown as Prisma.InputJsonValue },
        })
      }
    })
  }

  async saveTransition(order: PurchaseOrder): Promise<boolean> {
    const { status, txHash } = order.toProps()
    const { count } = await this.txHost.tx.mpOrder.updateMany({
      where: { id: order.id, status: order.persistedStatus ?? undefined },
      data: { status, txHash },
    })
    return count > 0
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
