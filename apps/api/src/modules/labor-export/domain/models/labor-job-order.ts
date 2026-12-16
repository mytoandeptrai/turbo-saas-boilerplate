import type { LaborSourceType } from '@/modules/labor-export/domain/enums/labor.enums'

export interface LaborJobOrder {
  id: string
  sourceUrl: string
  sourceName: string
  sourceType: LaborSourceType
  title: string
  /** ISO 3166-1 alpha-2 destination country */
  country: string
  industry: string | null
  location: string | null
  openings: number | null
  salary: string | null
  minAge: number | null
  maxAge: number | null
  gender: string | null
  contractDuration: string | null
  employer: string | null
  /** Vietnamese organisation sending the workers, as the page names it */
  agencyName: string | null
  /** Calendar dates, `YYYY-MM-DD` */
  deadline: string | null
  interviewDate: string | null
  summary: string
  lastCrawledAt: Date
}

export type LaborJobOrderDraft = Omit<LaborJobOrder, 'id' | 'lastCrawledAt'>
