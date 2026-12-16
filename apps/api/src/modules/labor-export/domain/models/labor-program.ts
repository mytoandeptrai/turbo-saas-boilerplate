import type {
  LaborProgramType,
  LaborSourceType,
} from '@/modules/labor-export/domain/enums/labor.enums'

export interface LaborProgram {
  id: string
  slug: string
  /** ISO 3166-1 alpha-2 destination country */
  country: string
  name: string
  programType: LaborProgramType
  industries: string[]
  minAge: number | null
  maxAge: number | null
  educationMin: string | null
  languageRequirement: string | null
  salary: string | null
  cost: string | null
  contractDuration: string | null
  operator: string | null
  sourceUrl: string
  sourceType: LaborSourceType
  summaryMd: string
  steps: string[]
  lastCrawledAt: Date | null
  updatedAt: Date
}

/** A programme as read from its source page; null means the page did not state the value. */
export interface LaborProgramDraft {
  slug: string
  country: string
  name: string
  programType: LaborProgramType
  industries: string[]
  minAge: number | null
  maxAge: number | null
  educationMin: string | null
  languageRequirement: string | null
  salary: string | null
  cost: string | null
  contractDuration: string | null
  operator: string | null
  sourceUrl: string
  sourceType: LaborSourceType
  summaryMd: string | null
  steps: string[]
}
