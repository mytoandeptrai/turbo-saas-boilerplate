export const SOURCING_PORT = Symbol('SOURCING_PORT')

export interface ProviderSnapshot {
  id: string
  name: string
  /** Revenue share in basis points */
  shareBps: number
  payoutAddress: string
  status: string
}

export interface SourcingPort {
  findProviderByName(name: string): Promise<ProviderSnapshot | null>
  findProvidersByIds(ids: string[]): Promise<ProviderSnapshot[]>
  /** Latest dataset of the provider whose resale rights are approved */
  findApprovedDatasetId(providerId: string): Promise<string | null>
}
