import { randomBytes } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'

import {
  toBusinessView,
  toDatasetView,
  toManagedProductView,
  toPayoutView,
  toProviderView,
  toSettingsView,
  toTransactionView,
} from '@/modules/marketplace/application/mappers'
import { FACILITATOR_PORT } from '@/modules/marketplace/application/ports/facilitator.port'
import { MARKETPLACE_REPOSITORY } from '@/modules/marketplace/application/ports/marketplace.repository.port'
import { isUsdcAmount, parseUsdc } from '@/modules/marketplace/domain/money'

import type { FacilitatorPort } from '@/modules/marketplace/application/ports/facilitator.port'
import type { MarketplaceRepository } from '@/modules/marketplace/application/ports/marketplace.repository.port'

const TREASURY = `0x${'7'.repeat(40)}`

export interface ProviderInput {
  name: string
  contractRef?: string
  shareBps: number
  payoutAddress?: string
}

export interface DatasetInput {
  providerId: string
  name: string
  acquisitionCost: string
  rights?: string
  storageRef: string
}

@Injectable()
export class AdminService {
  constructor(
    @Inject(MARKETPLACE_REPOSITORY) private readonly repository: MarketplaceRepository,
    @Inject(FACILITATOR_PORT) private readonly facilitator: FacilitatorPort,
  ) {}

  async listBusinesses(status?: string) {
    const businesses = await this.repository.listBusinesses({ status })
    return businesses.map(toBusinessView)
  }

  async setBusinessStatus(id: string, status: 'active' | 'suspended') {
    const business = await this.repository.findBusiness(id)
    if (!business) throw new NotFoundException('Business not found')
    if (business.isCompany && status === 'suspended') {
      throw new ConflictException('The operator business cannot be suspended')
    }
    return toBusinessView(await this.repository.updateBusiness(id, { status }))
  }

  async listProducts(query: {
    q?: string
    productType?: string
    page?: number
    pageSize?: number
  }) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.repository.listProducts({
      q: query.q?.trim() || undefined,
      productType: query.productType,
      page,
      pageSize,
    })
    return {
      object: 'list' as const,
      data: items.map(toManagedProductView),
      page,
      pageSize,
      total,
      hasMore: page * pageSize < total,
    }
  }

  /** Moderation: hide an infringing product or restore it */
  async setProductStatus(id: string, status: 'active' | 'hidden') {
    const product = await this.repository.findProductById(id)
    if (!product) throw new NotFoundException('Product not found')
    return toManagedProductView(await this.repository.updateProduct(id, { status }))
  }

  async listProviders() {
    return (await this.repository.listProviders()).map(toProviderView)
  }

  async createProvider(input: ProviderInput) {
    if (await this.repository.findProviderByName(input.name)) {
      throw new ConflictException(`Provider "${input.name}" already exists`)
    }
    return toProviderView(
      await this.repository.createProvider({
        name: input.name,
        contractRef: input.contractRef ?? '',
        shareBps: input.shareBps,
        payoutAddress: input.payoutAddress ?? '',
      }),
    )
  }

  async updateProvider(
    id: string,
    input: Partial<Omit<ProviderInput, 'name'>> & { status?: 'active' | 'suspended' },
  ) {
    const provider = await this.repository.updateProvider(id, input)
    if (!provider) throw new NotFoundException('Provider not found')
    return toProviderView(provider)
  }

  async listDatasets() {
    return (await this.repository.listDatasets()).map(toDatasetView)
  }

  async createDataset(input: DatasetInput) {
    if (!isUsdcAmount(input.acquisitionCost)) {
      throw new UnprocessableEntityException('acquisitionCost is not a valid USDC amount')
    }
    const providers = await this.repository.listProviders()
    if (!providers.some((provider) => provider.id === input.providerId)) {
      throw new UnprocessableEntityException('Provider not found')
    }
    return toDatasetView(
      await this.repository.createDataset({
        providerId: input.providerId,
        name: input.name,
        acquisitionCost: parseUsdc(input.acquisitionCost),
        rights: input.rights ?? '',
        storageRef: input.storageRef,
      }),
    )
  }

  /** Redistribution rights must be approved before a dataset can back a product */
  async setDatasetRights(id: string, rightsStatus: 'approved' | 'rejected') {
    const dataset = await this.repository.updateDatasetRights(id, rightsStatus)
    if (!dataset) throw new NotFoundException('Dataset not found')
    return toDatasetView(dataset)
  }

  async getSettings() {
    return toSettingsView(await this.repository.getSettings())
  }

  async updateSettings(input: {
    platformFeeBps?: number
    signetFeeBps?: number
    commissionBps?: number
  }) {
    return toSettingsView(await this.repository.updateSettings(input))
  }

  async listTransactions(query: {
    status?: string
    kind?: string
    businessId?: string
    page?: number
    pageSize?: number
  }) {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.repository.listTransactions({
      status: query.status,
      kind: query.kind,
      businessId: query.businessId,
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

  /** Provider shares accrued from model C sales that are not paid out yet */
  async listOutstanding() {
    const shares = await this.repository.listOutstandingShares()
    return shares.map((share) => ({
      providerId: share.provider.id,
      providerName: share.provider.name,
      payoutAddress: share.provider.payoutAddress,
      amount: share.amount.toString(),
      entryCount: share.entryCount,
      periodStart: share.periodStart,
      periodEnd: share.periodEnd,
    }))
  }

  /** Settles everything owed to one provider in a single transfer */
  async payProvider(providerId: string) {
    const outstanding = await this.repository.listOutstandingShares()
    const share = outstanding.find((candidate) => candidate.provider.id === providerId)
    if (!share) throw new ConflictException('Nothing is owed to this provider')
    if (!share.provider.payoutAddress) {
      throw new BadRequestException('The provider has no payout address')
    }
    const settlement = await this.facilitator.transfer({
      from: TREASURY,
      to: share.provider.payoutAddress,
      value: share.amount,
      network: 'base-sepolia',
    })
    const payout = await this.repository.createPayout(
      providerId,
      settlement.txHash ?? `0x${randomBytes(32).toString('hex')}`,
      share.periodEnd,
    )
    if (!payout) throw new ConflictException('Nothing is owed to this provider')
    return toPayoutView(payout)
  }

  async listPayouts() {
    return (await this.repository.listPayouts()).map(toPayoutView)
  }
}
