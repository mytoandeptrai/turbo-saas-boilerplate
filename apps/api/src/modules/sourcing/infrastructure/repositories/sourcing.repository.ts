import { TransactionHost } from '@nestjs-cls/transactional'
import { Injectable } from '@nestjs/common'

import type {
  DatasetWithProvider,
  NewDataset,
  NewProvider,
  ProviderPatch,
  SourcingRepository,
} from '@/modules/sourcing/application/ports/sourcing.repository.port'
import type { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma'
import type { MpDataset, MpProvider } from '@workspace/database'

@Injectable()
export class SourcingRepositoryImpl implements SourcingRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterPrisma>) {}

  listProviders(): Promise<MpProvider[]> {
    return this.txHost.tx.mpProvider.findMany({ orderBy: { name: 'asc' } })
  }

  async findProvidersByIds(ids: string[]): Promise<MpProvider[]> {
    if (ids.length === 0) return []
    return this.txHost.tx.mpProvider.findMany({ where: { id: { in: ids } } })
  }

  findProviderByName(name: string): Promise<MpProvider | null> {
    return this.txHost.tx.mpProvider.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    })
  }

  createProvider(data: NewProvider): Promise<MpProvider> {
    return this.txHost.tx.mpProvider.create({ data })
  }

  async updateProvider(id: string, patch: ProviderPatch): Promise<MpProvider | null> {
    const { count } = await this.txHost.tx.mpProvider.updateMany({ where: { id }, data: patch })
    return count ? this.txHost.tx.mpProvider.findUnique({ where: { id } }) : null
  }

  listDatasets(): Promise<DatasetWithProvider[]> {
    return this.txHost.tx.mpDataset.findMany({
      include: { provider: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  findApprovedDataset(providerId: string): Promise<MpDataset | null> {
    return this.txHost.tx.mpDataset.findFirst({
      where: { providerId, rightsStatus: 'approved' },
      orderBy: { createdAt: 'desc' },
    })
  }

  createDataset(data: NewDataset): Promise<DatasetWithProvider> {
    return this.txHost.tx.mpDataset.create({ data, include: { provider: true } })
  }

  async updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null> {
    const { count } = await this.txHost.tx.mpDataset.updateMany({
      where: { id },
      data: { rightsStatus },
    })
    return count
      ? this.txHost.tx.mpDataset.findUnique({ where: { id }, include: { provider: true } })
      : null
  }
}
