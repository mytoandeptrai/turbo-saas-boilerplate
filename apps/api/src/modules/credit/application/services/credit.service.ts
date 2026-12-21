import { randomUUID } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { CREDIT_REPOSITORY } from '@/modules/credit/application/ports/credit.repository.port'
import { CATALOG_PORT } from '@/shared-kernel/application/ports/catalog.port'
import { InsufficientCreditsError } from '@/shared-kernel/application/ports/credit.port'
import { FACILITATOR_PORT } from '@/shared-kernel/application/ports/facilitator.port'
import { LEDGER_PORT } from '@/shared-kernel/application/ports/ledger.port'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { UNIT_OF_WORK } from '@/shared-kernel/application/ports/unit-of-work.port'

import type { CreditRepository } from '@/modules/credit/application/ports/credit.repository.port'
import type { CatalogPort } from '@/shared-kernel/application/ports/catalog.port'
import type { CreditPort } from '@/shared-kernel/application/ports/credit.port'
import type { FacilitatorPort } from '@/shared-kernel/application/ports/facilitator.port'
import type { LedgerPort } from '@/shared-kernel/application/ports/ledger.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type { UnitOfWork } from '@/shared-kernel/application/ports/unit-of-work.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'

/** Prepaid credit wallets: one balance per payer and merchant */
@Injectable()
export class CreditService implements CreditPort {
  constructor(
    @Inject(CREDIT_REPOSITORY) private readonly repository: CreditRepository,
    @Inject(CATALOG_PORT) private readonly catalog: CatalogPort,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
    @Inject(LEDGER_PORT) private readonly ledger: LedgerPort,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
  ) {}

  /** Buys a prepaid package and deposits its credits into the merchant's pool */
  async topUp(user: AuthUser, slug: string, expectedPrice?: string) {
    const product = await this.catalog.findBySlug(slug)
    const business = product ? await this.merchants.findById(product.businessId) : null
    if (
      !product ||
      product.productType !== 'prepaid_package' ||
      product.status !== 'active' ||
      business?.status !== 'active' ||
      !product.credits
    ) {
      throw new NotFoundException('Credit package not found')
    }
    if (expectedPrice !== undefined && BigInt(expectedPrice) !== product.price) {
      throw new ConflictException('The package price has changed')
    }
    const credits = product.credits
    const payer = this.facilitator.walletOf(user.id)
    const settlement = await this.facilitator.transfer({
      from: payer,
      to: product.payTo,
      value: product.price,
      network: product.network,
    })
    if (!settlement.success) {
      throw new BadRequestException(settlement.errorReason ?? 'Payment failed')
    }

    const bizTxId = `topup-${randomUUID()}`
    // The deposit and its ledger entry commit together
    await this.unitOfWork.run(async () => {
      await this.repository.deposit({
        businessId: product.businessId,
        payer,
        credits,
        reference: bizTxId,
      })
      await this.ledger.recordSale({
        bizTxId,
        idempotencyKey: bizTxId,
        businessId: product.businessId,
        productId: product.id,
        orderId: null,
        kind: 'credit_topup',
        source: null,
        soldByOperator: business.isCompany,
        payer,
        payTo: product.payTo,
        price: product.price,
        creditsUsed: 0,
        cacheHit: false,
        txHash: settlement.txHash ?? null,
      })
    })
    return {
      businessId: product.businessId,
      creditsAdded: credits,
      balance: await this.repository.getBalance(product.businessId, payer),
      txHash: settlement.txHash ?? null,
    }
  }

  async listAccounts(user: AuthUser) {
    const accounts = await this.repository.listAccounts(this.facilitator.walletOf(user.id))
    const businesses = await this.merchants.findByIds(accounts.map((a) => a.businessId))
    const businessOf = new Map(businesses.map((business) => [business.id, business]))
    return accounts.flatMap((account) => {
      const business = businessOf.get(account.businessId)
      if (!business) return []
      return [
        {
          id: account.id,
          businessId: account.businessId,
          businessName: business.name,
          businessSlug: business.slug,
          balance: account.balance,
          ledger: account.ledger.map((entry) => ({
            id: entry.id,
            kind: entry.kind,
            amount: entry.amount,
            reference: entry.reference,
            createdAt: entry.createdAt,
          })),
        },
      ]
    })
  }

  // ----- CREDIT_PORT -----

  balanceOf(businessId: string, payer: string): Promise<number> {
    return this.repository.getBalance(businessId, payer)
  }

  async debit(spend: {
    businessId: string
    payer: string
    credits: number
    reference: string
  }): Promise<void> {
    if (!(await this.repository.withdraw(spend))) throw new InsufficientCreditsError()
  }
}
