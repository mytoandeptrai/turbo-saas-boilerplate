import { randomUUID } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import { DomainEventPublisher } from '@/app/events/domain-event-publisher'
import { PURCHASE_ORDER_REPOSITORY } from '@/modules/commerce/application/ports/purchase-order.repository.port'
import { OrderViewAssembler } from '@/modules/commerce/application/services/order-view.assembler'
import { PurchaseOrder } from '@/modules/commerce/domain/aggregates/purchase-order.aggregate'
import { InvalidOrderTransitionError } from '@/modules/commerce/domain/errors'
import { toOffsetList, toOptionalPageRequest } from '@/shared-kernel/application/pagination'
import { CATALOG_PORT, OutOfStockError } from '@/shared-kernel/application/ports/catalog.port'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import {
  DuplicateTransactionError,
  LEDGER_PORT,
} from '@/shared-kernel/application/ports/ledger.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'

import type {
  OrderListQuery,
  PurchaseOrderRepository,
} from '@/modules/commerce/application/ports/purchase-order.repository.port'
import type { CatalogPort } from '@/shared-kernel/application/ports/catalog.port'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type { LedgerPort } from '@/shared-kernel/application/ports/ledger.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

export interface CheckoutInput {
  items: { slug: string; quantity: number }[]
  customerName: string
  customerEmail: string
  shippingAddress: string
}

const PAYMENT_NETWORK = 'base-sepolia'

const orderNo = () => `ORD-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`

class OrderChangedError extends Error {}

/** Buyer-side order flows: checkout, payment, cancellation */
@Injectable()
export class CheckoutService {
  constructor(
    @Inject(PURCHASE_ORDER_REPOSITORY) private readonly orders: PurchaseOrderRepository,
    @Inject(CATALOG_PORT) private readonly catalog: CatalogPort,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    @Inject(LEDGER_PORT) private readonly ledger: LedgerPort,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    private readonly views: OrderViewAssembler,
    private readonly eventPublisher: DomainEventPublisher,
  ) {}

  /** Creates one order per merchant, awaiting payment */
  async checkout(user: AuthUser, input: CheckoutInput) {
    const quantities = new Map<string, number>()
    for (const item of input.items) {
      quantities.set(item.slug, (quantities.get(item.slug) ?? 0) + item.quantity)
    }
    const products = await this.catalog.findBySlugs([...quantities.keys()])
    const sellers = await this.merchants.findByIds(products.map((p) => p.businessId))
    const activeSellers = new Set(
      sellers.filter((seller) => seller.status === 'active').map((seller) => seller.id),
    )
    const payer = this.facilitator.walletOf(user.id)
    const orders = new Map<string, PurchaseOrder>()

    for (const [slug, quantity] of quantities) {
      const product = products.find((candidate) => candidate.slug === slug)
      if (
        !product ||
        product.productType !== 'ecommerce' ||
        product.status !== 'active' ||
        !activeSellers.has(product.businessId)
      ) {
        throw new UnprocessableEntityException(`Product "${slug}" is not available`)
      }
      if (product.stock !== null && product.stock < quantity) {
        throw new ConflictException(`"${product.name}" has only ${product.stock} left in stock`)
      }
      const order =
        orders.get(product.businessId) ??
        PurchaseOrder.place({
          id: randomUUID(),
          orderNo: orderNo(),
          businessId: product.businessId,
          payer,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          shippingAddress: input.shippingAddress,
        })
      order.addLine({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        quantity,
        unitPrice: product.price,
      })
      orders.set(product.businessId, order)
    }

    const placed = [...orders.values()]
    for (const order of placed) order.confirm()
    await this.orders.createMany(placed)
    for (const order of placed) await this.eventPublisher.publishEventsForAggregate(order)
    return this.#views(placed.map((order) => order.id))
  }

  async payOrder(user: AuthUser, orderId: string) {
    const order = await this.#requireOwn(user, orderId)
    if (!order.isAwaitingPayment) throw new ConflictException('Order is not awaiting payment')
    const seller = await this.merchants.findById(order.businessId)
    if (seller?.status !== 'active') {
      throw new ConflictException('This merchant is not accepting payments')
    }
    const payTo = seller.smartAccounts[PAYMENT_NETWORK]
    if (!payTo) throw new ConflictException('Merchant has no smart account to receive payment')

    const settlement = await this.facilitator.transfer({
      from: order.payer,
      to: payTo,
      value: order.total,
      network: PAYMENT_NETWORK,
    })
    if (!settlement.success) {
      throw new BadRequestException(settlement.errorReason ?? 'Payment failed')
    }
    order.markPaid(settlement.txHash ?? null)

    try {
      // The status change, the stock and the ledger entry commit together
      await this.unitOfWork.run(async () => {
        if (!(await this.orders.saveTransition(order))) throw new OrderChangedError()
        await this.catalog.reserveStock(order.items)
        await this.ledger.recordSale({
          // One settlement per order: paying twice hits the unique constraint
          bizTxId: `order-${order.orderNo}`,
          idempotencyKey: `order-${order.orderNo}`,
          businessId: order.businessId,
          productId: null,
          orderId: order.id,
          kind: 'order',
          source: null,
          soldByOperator: seller.isCompany,
          payer: order.payer,
          payTo,
          price: order.total,
          creditsUsed: 0,
          cacheHit: false,
          txHash: settlement.txHash ?? null,
        })
      })
    } catch (error) {
      if (error instanceof OutOfStockError) throw new ConflictException(error.message)
      if (error instanceof OrderChangedError || error instanceof DuplicateTransactionError) {
        throw new ConflictException('Order is not awaiting payment')
      }
      throw error
    }
    await this.eventPublisher.publishEventsForAggregate(order)
    return (await this.#views([order.id]))[0]!
  }

  async cancelOrder(user: AuthUser, orderId: string) {
    const order = await this.#requireOwn(user, orderId)
    try {
      order.cancel()
    } catch (error) {
      if (error instanceof InvalidOrderTransitionError) {
        throw new ConflictException('Only unpaid orders can be cancelled')
      }
      throw error
    }
    if (!(await this.orders.saveTransition(order))) {
      throw new ConflictException('Only unpaid orders can be cancelled')
    }
    await this.eventPublisher.publishEventsForAggregate(order)
    return (await this.#views([order.id]))[0]!
  }

  async listOrders(user: AuthUser, query: OrderListQuery = {}) {
    const request = toOptionalPageRequest(query)
    const { items, total } = await this.orders.listPage(
      { payer: this.facilitator.walletOf(user.id), status: query.status },
      request,
    )
    return toOffsetList({ items: await this.views.toViews(items), total }, request, (view) => view)
  }

  async #requireOwn(user: AuthUser, orderId: string): Promise<PurchaseOrder> {
    const order = await this.orders.findById(orderId)
    if (!order) throw new NotFoundException('Order not found')
    if (!order.isPlacedBy(this.facilitator.walletOf(user.id))) {
      throw new ForbiddenException('This is not your order')
    }
    return order
  }

  async #views(ids: string[]) {
    return this.views.toViews(await this.orders.findByIds(ids))
  }
}
