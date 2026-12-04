import type { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import type {
  VisaPathway,
  VisaPathwayDraft,
} from '@/modules/visa-pathways/domain/models/visa-pathway'

export interface VisaPathwayFilter {
  countries?: string[]
  categories?: VisaCategory[]
}

export interface VisaPathwayRepository {
  /** Every pathway matching the filter, ordered by country then subclass. */
  findAll(filter: VisaPathwayFilter): Promise<VisaPathway[]>
  findById(id: string): Promise<VisaPathway | null>
  findBySlug(slug: string): Promise<VisaPathway | null>
  /**
   * Creates or updates the pathway identified by country + visa subclass.
   * Values the draft leaves null keep what is already stored.
   */
  upsert(draft: VisaPathwayDraft): Promise<void>
}

export const VISA_PATHWAY_REPOSITORY = Symbol('VISA_PATHWAY_REPOSITORY')
