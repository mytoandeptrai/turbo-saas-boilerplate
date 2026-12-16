import type {
  LaborAgencyStatus,
  LaborProgramType,
  LaborSourceType,
} from '@/modules/labor-export/domain/enums/labor.enums'
import type {
  LaborAgency,
  LaborAgencyEntry,
} from '@/modules/labor-export/domain/models/labor-agency'
import type {
  LaborJobOrder,
  LaborJobOrderDraft,
} from '@/modules/labor-export/domain/models/labor-job-order'
import type {
  LaborProgram,
  LaborProgramDraft,
} from '@/modules/labor-export/domain/models/labor-program'

export interface Page {
  page: number
  pageSize: number
}

export interface LaborProgramFilter {
  countries?: string[]
  programType?: LaborProgramType
}

export interface LaborProgramRepository {
  findAll(filter: LaborProgramFilter): Promise<LaborProgram[]>
  findBySlug(slug: string): Promise<LaborProgram | null>
  /** Creates or updates by slug; values the draft leaves null keep what is stored. */
  upsert(draft: LaborProgramDraft): Promise<void>
}

export interface LaborJobOrderFilter {
  countries?: string[]
  sourceType?: LaborSourceType
  /** Matches the title, industry, location and employer */
  search?: string
}

export interface LaborJobOrderRepository {
  /** Every order matching the filter, most recently seen first. */
  findAll(filter: LaborJobOrderFilter): Promise<LaborJobOrder[]>
  findById(id: string): Promise<LaborJobOrder | null>
  /** Creates or updates by source URL and stamps the crawl time. */
  upsert(draft: LaborJobOrderDraft): Promise<void>
  /** Stamps the crawl time of an order whose page has not changed. */
  markSeen(sourceUrl: string): Promise<void>
}

export interface LaborAgencyFilter {
  search?: string
  status?: LaborAgencyStatus
  country?: string
}

export interface LaborAgencyRepository {
  findPaginated(
    filter: LaborAgencyFilter,
    page: Page,
  ): Promise<{ data: LaborAgency[]; total: number; lastVerifiedAt: Date | null }>
  /** Every entry of the registries that cover a country. */
  findByCountry(country: string): Promise<LaborAgency[]>
  /** Creates or updates by registry number and stamps the verification time. */
  upsertMany(entries: LaborAgencyEntry[]): Promise<number>
}

export const LABOR_PROGRAM_REPOSITORY = Symbol('LABOR_PROGRAM_REPOSITORY')
export const LABOR_JOB_ORDER_REPOSITORY = Symbol('LABOR_JOB_ORDER_REPOSITORY')
export const LABOR_AGENCY_REPOSITORY = Symbol('LABOR_AGENCY_REPOSITORY')
