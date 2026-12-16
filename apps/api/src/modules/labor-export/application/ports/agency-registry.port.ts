import type { AgencyRegistrySource } from '@/modules/labor-export/application/ports/labor-source-catalog'
import type { LaborAgencyEntry } from '@/modules/labor-export/domain/models/labor-agency'

/** Downloads one published list of a registry and reads its entries. */
export interface AgencyRegistryReader {
  read(source: AgencyRegistrySource): Promise<LaborAgencyEntry[]>
}

export const AGENCY_REGISTRY_READER = Symbol('AGENCY_REGISTRY_READER')
