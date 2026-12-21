import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { isUUID } from 'class-validator'

import { SOURCING_REPOSITORY } from '@/modules/sourcing/application/ports/sourcing.repository.port'
import { toOffsetList, toOptionalPageRequest } from '@/shared-kernel/application/pagination'
import { MERCHANT_PORT } from '@/shared-kernel/application/ports/merchant.port'
import { isUsdcAmount, parseUsdc } from '@/shared-kernel/domain/value-objects/usdc'

import type {
  DatasetFilter,
  DatasetWithProvider,
  ProviderFilter,
  SourcingRepository,
} from '@/modules/sourcing/application/ports/sourcing.repository.port'
import type { MerchantPort } from '@/shared-kernel/application/ports/merchant.port'
import type {
  ProviderSnapshot,
  SourcingPort,
} from '@/shared-kernel/application/ports/sourcing.port'
import type { AuthUser } from '@/shared-kernel/infrastructure/types/auth-user'
import type { MpProvider } from '@workspace/database'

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

const toProviderView = (provider: MpProvider) => ({
  id: provider.id,
  name: provider.name,
  contractRef: provider.contractRef,
  shareBps: provider.shareBps,
  payoutAddress: provider.payoutAddress,
  status: provider.status,
  createdAt: provider.createdAt,
})

const toDatasetView = (dataset: DatasetWithProvider) => ({
  id: dataset.id,
  providerId: dataset.providerId,
  providerName: dataset.provider.name,
  name: dataset.name,
  acquisitionCost: dataset.acquisitionCost.toString(),
  rights: dataset.rights,
  rightsStatus: dataset.rightsStatus,
  storageRef: dataset.storageRef,
  createdAt: dataset.createdAt,
})

const toSnapshot = (provider: MpProvider): ProviderSnapshot => ({
  id: provider.id,
  name: provider.name,
  shareBps: provider.shareBps,
  payoutAddress: provider.payoutAddress,
  status: provider.status,
})

/** Data providers, their contracts and the datasets bought from them (models B and C) */
@Injectable()
export class SourcingService implements SourcingPort {
  constructor(
    @Inject(SOURCING_REPOSITORY) private readonly repository: SourcingRepository,
    @Inject(MERCHANT_PORT) private readonly merchants: MerchantPort,
  ) {}

  async listProviders(query: ProviderFilter & { page?: number; pageSize?: number } = {}) {
    const request = toOptionalPageRequest(query)
    const page = await this.repository.listProviderPage(
      { q: query.q?.trim() || undefined, status: query.status },
      request,
    )
    return toOffsetList(page, request, toProviderView)
  }

  /** Providers a company merchant can attach to model B / C products */
  async listAvailableTo(user: AuthUser, businessId: string) {
    const business = await this.merchants.requireManagedBy(user, businessId)
    if (!business.isCompany) return []
    const providers = await this.repository.listProviders()
    return providers.filter((provider) => provider.status === 'active').map(toProviderView)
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

  async listDatasets(query: DatasetFilter & { page?: number; pageSize?: number } = {}) {
    const request = toOptionalPageRequest(query)
    const page = await this.repository.listDatasetPage(
      {
        q: query.q?.trim() || undefined,
        providerId: query.providerId,
        rightsStatus: query.rightsStatus,
      },
      request,
    )
    return toOffsetList(page, request, toDatasetView)
  }

  async createDataset(input: DatasetInput) {
    if (!isUsdcAmount(input.acquisitionCost)) {
      throw new UnprocessableEntityException('acquisitionCost is not a valid USDC amount')
    }
    const [provider] = await this.findProvidersByIds([input.providerId])
    if (!provider) throw new UnprocessableEntityException('Provider not found')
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

  // ----- SOURCING_PORT -----

  async findProviderByName(name: string): Promise<ProviderSnapshot | null> {
    const provider = await this.repository.findProviderByName(name)
    return provider ? toSnapshot(provider) : null
  }

  async findProvidersByIds(ids: string[]): Promise<ProviderSnapshot[]> {
    // A malformed id would be rejected by the uuid column instead of matching nothing
    const valid = [...new Set(ids)].filter((id) => isUUID(id))
    return (await this.repository.findProvidersByIds(valid)).map(toSnapshot)
  }

  async findApprovedDatasetId(providerId: string): Promise<string | null> {
    return (await this.repository.findApprovedDataset(providerId))?.id ?? null
  }
}
