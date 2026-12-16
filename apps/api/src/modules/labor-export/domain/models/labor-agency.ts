import type { LaborAgencyStatus } from '@/modules/labor-export/domain/enums/labor.enums'

export interface LaborAgency {
  id: string
  /** Number the registry gives the organisation, e.g. OTIT "VNM000004" */
  registryNumber: string
  registry: string
  /** ISO 3166-1 alpha-2 country the organisation may send workers to */
  country: string
  name: string
  address: string | null
  website: string | null
  status: LaborAgencyStatus
  /** Calendar dates, `YYYY-MM-DD` */
  approvedOn: string | null
  removedOn: string | null
  sourceUrl: string
  lastVerifiedAt: Date
}

export type LaborAgencyEntry = Omit<LaborAgency, 'id' | 'lastVerifiedAt'>
