import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'
import { MpDataset, MpProvider } from '@workspace/database'
import { ILike, In } from 'typeorm'

import { escapeLike } from '@/shared-kernel/infrastructure/utils/escape-like'

import type {
  DatasetFilter,
  DatasetWithProvider,
  NewDataset,
  NewProvider,
  ProviderFilter,
  ProviderPatch,
  SourcingRepository,
} from '@/modules/sourcing/application/ports/sourcing.repository.port'
import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm'

@Injectable()
export class SourcingRepositoryImpl implements SourcingRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {}

  get #providers() {
    return this.txHost.tx.getRepository(MpProvider)
  }

  get #datasets() {
    return this.txHost.tx.getRepository(MpDataset)
  }

  listProviders(): Promise<MpProvider[]> {
    return this.#providers.find({ order: { name: 'ASC' } })
  }

  async listProviderPage(filter: ProviderFilter, request: PageRequest): Promise<Page<MpProvider>> {
    const [items, total] = await this.#providers.findAndCount({
      where: {
        status: filter.status,
        ...(filter.q ? { name: ILike(`%${escapeLike(filter.q)}%`) } : {}),
      },
      // The id breaks ties so pages never overlap
      order: { name: 'ASC', id: 'ASC' },
      skip: (request.page - 1) * request.pageSize,
      take: request.pageSize,
    })
    return { items, total }
  }

  async findProvidersByIds(ids: string[]): Promise<MpProvider[]> {
    if (ids.length === 0) return []
    return this.#providers.findBy({ id: In(ids) })
  }

  findProviderByName(name: string): Promise<MpProvider | null> {
    return this.#providers
      .createQueryBuilder('provider')
      .where('LOWER(provider.name) = LOWER(:name)', { name })
      .getOne()
  }

  createProvider(data: NewProvider): Promise<MpProvider> {
    return this.#providers.save(this.#providers.create(data))
  }

  async updateProvider(id: string, patch: ProviderPatch): Promise<MpProvider | null> {
    if (Object.keys(patch).length > 0) await this.#providers.update({ id }, patch)
    return this.#providers.findOneBy({ id })
  }

  async listDatasetPage(
    filter: DatasetFilter,
    request: PageRequest,
  ): Promise<Page<DatasetWithProvider>> {
    const [items, total] = await this.#datasets.findAndCount({
      where: {
        providerId: filter.providerId,
        rightsStatus: filter.rightsStatus,
        ...(filter.q ? { name: ILike(`%${escapeLike(filter.q)}%`) } : {}),
      },
      relations: { provider: true },
      // The id breaks ties so pages never overlap
      order: { createdAt: 'DESC', id: 'ASC' },
      skip: (request.page - 1) * request.pageSize,
      take: request.pageSize,
    })
    return { items, total }
  }

  findApprovedDataset(providerId: string): Promise<MpDataset | null> {
    return this.#datasets.findOne({
      where: { providerId, rightsStatus: 'approved' },
      order: { createdAt: 'DESC' },
    })
  }

  async createDataset(data: NewDataset): Promise<DatasetWithProvider> {
    const { id } = await this.#datasets.save(this.#datasets.create(data))
    return this.#datasets.findOneOrFail({ where: { id }, relations: { provider: true } })
  }

  async updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null> {
    const result = await this.#datasets.update({ id }, { rightsStatus })
    return result.affected
      ? this.#datasets.findOne({ where: { id }, relations: { provider: true } })
      : null
  }
}
