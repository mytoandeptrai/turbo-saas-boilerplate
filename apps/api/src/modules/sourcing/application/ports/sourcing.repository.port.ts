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

export interface SourcingRepository {
  listProviders(): Promise<MpProvider[]>
  findProvidersByIds(ids: string[]): Promise<MpProvider[]>
  /** Case-insensitive */
  findProviderByName(name: string): Promise<MpProvider | null>
  createProvider(data: NewProvider): Promise<MpProvider>
  updateProvider(id: string, patch: ProviderPatch): Promise<MpProvider | null>

  listDatasets(): Promise<DatasetWithProvider[]>
  /** Latest dataset of the provider with approved resale rights */
  findApprovedDataset(providerId: string): Promise<MpDataset | null>
  createDataset(data: NewDataset): Promise<DatasetWithProvider>
  updateDatasetRights(id: string, rightsStatus: string): Promise<DatasetWithProvider | null>
}
