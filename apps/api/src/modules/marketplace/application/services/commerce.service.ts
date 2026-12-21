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

import {
  toBusinessView,
  toCreditAccountView,
  toOrderView,
  toTransactionView,
} from '@/modules/marketplace/application/mappers'
import { FACILITATOR_PORT } from '@/modules/marketplace/application/ports/facilitator.port'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import { AccessService, walletFor } from '@/modules/marketplace/application/services/access.service'
import { accountSale } from '@/modules/marketplace/domain/accounting'
import {
  DuplicateTransactionError,
  InvalidOrderStateError,
  OutOfStockError,
} from '@/modules/marketplace/domain/errors'

import type { FacilitatorPort } from '@/modules/marketplace/application/ports/facilitator.port'
import type {
  MarketplaceRepository,
  NewOrder,
} from '@/modules/marketplace/application/ports/marketplace.repository.port'
import type { CurrentUser } from '@/modules/marketplace/application/services/access.service'

export interface CheckoutInput {
  items: { slug: string; quantity: number }[]
  customerName: string
  customerEmail: string
  shippingAddress: string
}

const orderNo = () => `ORD-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`

/** Buyer-side flows: checkout, order payment, credit top-up */
@Injectable()
export class CommerceService {
  constructor(
    @Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    private readonly access: AccessService,
  ) {}

  async me(user: CurrentUser) {
    const businesses = await this.repository.listBusinesses({ ownerId: user.id })
    return {
      email: user.email,
      wallet: walletFor(user.id),
      isAdmin: this.access.isAdmin(user),
      businesses: businesses.map(toBusinessView),
    }
  }

  /** Creates one order per merchant, awaiting payment */
  async checkout(user: CurrentUser, input: CheckoutInput) {
    const quantities = new Map<string, number>()
    for (const item of input.items) {
      quantities.set(item.slug, (quantities.get(item.slug) ?? 0) + item.quantity)
    }
    const products = await this.repository.findProductsBySlugs([...quantities.keys()])
    const orders = new Map<string, NewOrder>()

    for (const [slug, quantity] of quantities) {
      const product = products.find((candidate) => candidate.slug === slug)
      if (
        !product ||
        product.productType !== 'ecommerce' ||
        product.status !== 'active' ||
        product.business.status !== 'active'
      ) {
        throw new UnprocessableEntityException(`Product "${slug}" is not available`)
      }
      if (product.stock !== null && product.stock < quantity) {
        throw new ConflictException(`"${product.name}" has only ${product.stock} left in stock`)
      }
      const order = orders.get(product.businessId) ?? {
        orderNo: orderNo(),
        businessId: product.businessId,
        payer: walletFor(user.id),
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
        status: 'payment_pending',
        items: [],
        total: 0n,
      }
      order.items.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        quantity,
        unitPrice: product.price.toString(),
      })
      order.total += product.price * BigInt(quantity)
      orders.set(product.businessId, order)
    }

    const created = await this.repository.createOrders([...orders.values()])
    return this.#views(created.map((order) => order.id))
  }

  async payOrder(user: CurrentUser, orderId: string) {
    const order = await this.#ownOrder(user, orderId)
    if (order.status !== 'payment_pending') {
      throw new ConflictException('Order is not awaiting payment')
    }
    if (order.business.status !== 'active') {
      throw new ConflictException('This merchant is not accepting payments')
    }
    const network = 'base-sepolia'
    const payTo = (order.business.smartAccounts as Record<string, string>)[network]
    if (!payTo) throw new ConflictException('Merchant has no smart account to receive payment')

    const settlement = await this.facilitator.transfer({
      from: order.payer,
      to: payTo,
      value: order.total,
      network,
    })
    if (!settlement.success) {
      throw new BadRequestException(settlement.errorReason ?? 'Payment failed')
    }

    const accounting = accountSale(
      {
        amount: order.total,
        isCompany: order.business.isCompany,
        source: null,
        unitCost: 0n,
        providerShareBps: null,
        cacheHit: false,
      },
      await this.repository.getSettings(),
    )
    try {
      await this.repository.recordTransaction({
        // One settlement per order: paying twice hits the unique constraint
        bizTxId: `order-${order.orderNo}`,
        idempotencyKey: `order-${order.orderNo}`,
        businessId: order.businessId,
        productId: null,
        orderId: order.id,
        kind: 'order',
        source: null,
        payer: order.payer,
        payTo,
        amount: order.total,
        creditsUsed: 0,
        revenue: accounting.revenue,
        signetFee: accounting.signetFee,
        status: 'settled',
        cacheHit: false,
        txHash: settlement.txHash ?? null,
        failureReason: null,
        costs: [],
        payOrder: true,
      })
    } catch (error) {
      if (error instanceof OutOfStockError) throw new ConflictException(error.message)
      if (error instanceof InvalidOrderStateError || error instanceof DuplicateTransactionError) {
        throw new ConflictException('Order is not awaiting payment')
      }
      throw error
    }
    return (await this.#views([order.id]))[0]!
  }

  async cancelOrder(user: CurrentUser, orderId: string) {
    const order = await this.#ownOrder(user, orderId)
    const cancelled = await this.repository.transitionOrder(
      order.id,
      'payment_pending',
      'cancelled',
    )
    if (!cancelled) throw new ConflictException('Only unpaid orders can be cancelled')
    return (await this.#views([order.id]))[0]!
  }

  async listOrders(user: CurrentUser) {
    const orders = await this.repository.listOrders({ payer: walletFor(user.id) })
    return orders.map(toOrderView)
  }

  /** Buys a prepaid package and deposits its credits into the merchant's pool */
  async topUp(user: CurrentUser, slug: string) {
    const product = await this.repository.findProductBySlug(slug)
    if (
      !product ||
      product.productType !== 'prepaid_package' ||
      product.status !== 'active' ||
      product.business.status !== 'active' ||
      !product.credits
    ) {
      throw new NotFoundException('Credit package not found')
    }
    const payer = walletFor(user.id)
    const settlement = await this.facilitator.transfer({
      from: payer,
      to: product.payTo,
      value: product.price,
      network: product.network,
    })
    if (!settlement.success) {
      throw new BadRequestException(settlement.errorReason ?? 'Payment failed')
    }
    const accounting = accountSale(
      {
        amount: product.price,
        isCompany: product.business.isCompany,
        source: null,
        unitCost: 0n,
        providerShareBps: null,
        cacheHit: false,
      },
      await this.repository.getSettings(),
    )
    const bizTxId = `topup-${randomUUID()}`
    await this.repository.recordTransaction({
      bizTxId,
      idempotencyKey: bizTxId,
      businessId: product.businessId,
      productId: product.id,
      orderId: null,
      kind: 'credit_topup',
      source: null,
      payer,
      payTo: product.payTo,
      amount: product.price,
      creditsUsed: 0,
      revenue: accounting.revenue,
      signetFee: accounting.signetFee,
      status: 'settled',
      cacheHit: false,
      txHash: settlement.txHash ?? null,
      failureReason: null,
      costs: [],
      creditDelta: product.credits,
    })
    return {
      businessId: product.businessId,
      creditsAdded: product.credits,
      balance: await this.repository.getCreditBalance(product.businessId, payer),
      txHash: settlement.txHash ?? null,
    }
  }

  async listCredits(user: CurrentUser) {
    const accounts = await this.repository.listCreditAccounts(walletFor(user.id))
    return accounts.map(toCreditAccountView)
  }

  async listTransactions(user: CurrentUser, page = 1, pageSize = 20) {
    const { items, total } = await this.repository.listTransactions({
      payer: walletFor(user.id),
      page,
      pageSize,
    })
    return {
      object: 'list' as const,
      data: items.map(toTransactionView),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  async #ownOrder(user: CurrentUser, orderId: string) {
    const order = await this.repository.findOrder(orderId)
    if (!order) throw new NotFoundException('Order not found')
    if (order.payer !== walletFor(user.id)) throw new ForbiddenException('This is not your order')
    return order
  }

  async #views(ids: string[]) {
    const orders = await Promise.all(ids.map((id) => this.repository.findOrder(id)))
    return orders.filter((order) => order !== null).map(toOrderView)
  }
}
