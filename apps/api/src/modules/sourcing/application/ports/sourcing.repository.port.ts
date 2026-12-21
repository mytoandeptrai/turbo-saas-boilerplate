import type { Page, PageRequest } from '@/shared-kernel/application/pagination'
import type { MpDataset, MpProvider } from '@workspace/database'

export const SOURCING_REPOSITORY = Symbol('SOURCING_REPOSITORY')

export type DatasetWithProvider = MpDataset & { provider: MpProvider }

export type NewProvider = Pick<MpProvider, 'name' | 'contractRef' | 'shareBps' | 'payoutAddress'>
export type ProviderPatch = Partial<
  Pick<MpProvider, 'contractRef' | 'shareBps' | 'payoutAddress' | 'status'>
>
export type NewDataset = Pick<
  MpDataset,
  'providerId' | 'name' | 'acquisitionCost' | 'rights' | 'storageRef'
>

export interface ProviderFilter {
  /** Case-insensitive match on the name */
  q?: string
  status?: string
}

export interface DatasetFilter {
  /** Case-insensitive match on the name */
  q?: string
  providerId?: string
  rightsStatus?: string
}

export interface SourcingRepository {
  listProviders(): Promise<MpProvider[]>
  /** By name */
  listProviderPage(filter: ProviderFilter, request: PageRequest): Promise<Page<MpProvider>>
  findProvidersByIds(ids: string[]): Promise<MpProvider[]>
  /** Case-insensitive */
  findProviderByName(name: string): Promise<MpProvider | null>
  createProvider(data: NewProvider): Promise<MpProvider>
  updateProvider(id: string, patch: ProviderPatch): Promise<MpProvider | null>

  /** Newest first */
  listDatasetPage(filter: DatasetFilter, request: PageRequest): Promise<Page<DatasetWithProvider>>
  /** Latest dataset of the provider with approved resale rights */
  findApprovedDataset(providerId: string): Promise<MpDataset | null>
  createDataset(data: NewDataset): Promise<DatasetWithProvider>
  updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null>
}
