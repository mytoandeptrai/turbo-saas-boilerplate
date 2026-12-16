import type { ExtractionTask } from '@/shared-kernel/application/ports/page-extraction.port'

/** A programme as read from its page; null means "not stated". */
export interface ExtractedLaborProgram {
  industries: string[]
  minAge: number | null
  maxAge: number | null
  educationMin: string | null
  languageRequirement: string | null
  salary: string | null
  cost: string | null
  contractDuration: string | null
  operator: string | null
  summaryMd: string | null
  steps: string[]
}

/** A job order as read from its listing page; null means "not stated". */
export interface ExtractedJobOrder {
  /** False when the page is not a recruitment notice for work abroad */
  isJobOrder: boolean
  title: string | null
  /** ISO 3166-1 alpha-2, upper case */
  country: string | null
  industry: string | null
  location: string | null
  openings: number | null
  salary: string | null
  minAge: number | null
  maxAge: number | null
  gender: string | null
  contractDuration: string | null
  employer: string | null
  agencyName: string | null
  /** `YYYY-MM-DD` */
  deadline: string | null
  interviewDate: string | null
  summary: string | null
}

export type LaborProgramExtractionTask = ExtractionTask<ExtractedLaborProgram>
export type JobOrderExtractionTask = ExtractionTask<ExtractedJobOrder>

export const LABOR_PROGRAM_EXTRACTION_TASK = Symbol('LABOR_PROGRAM_EXTRACTION_TASK')
export const JOB_ORDER_EXTRACTION_TASK = Symbol('JOB_ORDER_EXTRACTION_TASK')
