import { z } from 'zod'

import type {
  JobOrderExtractionTask,
  LaborProgramExtractionTask,
} from '@/modules/labor-export/application/ports/labor-extraction.port'

const nullable = <T extends z.ZodTypeAny>(schema: T) =>
  schema.nullish().transform((value) => value ?? null)
const text = nullable(z.string().trim().min(1))
const age = nullable(z.number().int().min(15).max(80))
const list = z
  .array(z.string().trim().min(1))
  .nullish()
  .transform((value) => value ?? [])
const isoDate = nullable(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).refine(
  (value) => value === null || !Number.isNaN(Date.parse(value)),
  'Not a calendar date',
)

export const laborProgramExtractionSchema = z.object({
  industries: list,
  minAge: age,
  maxAge: age,
  educationMin: text,
  languageRequirement: text,
  salary: text,
  cost: text,
  contractDuration: text,
  operator: text,
  summaryMd: text,
  steps: list,
})

export const jobOrderExtractionSchema = z.object({
  isJobOrder: z.boolean(),
  title: text,
  country: nullable(
    z
      .string()
      .trim()
      .length(2)
      .transform((value) => value.toUpperCase()),
  ),
  industry: text,
  location: text,
  openings: nullable(z.number().int().positive()),
  salary: text,
  minAge: age,
  maxAge: age,
  gender: text,
  contractDuration: text,
  employer: text,
  agencyName: text,
  deadline: isoDate,
  interviewDate: isoDate,
  summary: text,
})

const SHARED_RULES = `Rules:
- Use only what the page states. Never guess or use outside knowledge.
- Use null for any value the page does not state, and [] for an empty list.
- Write every text value in Vietnamese, short and factual, without marketing language.
- Keep amounts exactly as the page gives them, with their currency and period.
- Numbers are plain JSON numbers. Answer with the JSON object only.`

export const LABOR_PROGRAM_SYSTEM_PROMPT = `You extract facts about an overseas employment programme for Vietnamese workers from one web page.

Return ONE JSON object with exactly these keys:
- industries: sectors or occupations the programme recruits for (short names)
- minAge, maxAge: inclusive age limits as integers
- educationMin: minimum education or qualification required
- languageRequirement: language test or level required
- salary: wage the page states, with currency and period (e.g. "khoảng 150.000 yên/tháng")
- cost: fees or deposit the worker pays, or that the programme is free of charge
- contractDuration: length of the contract or stay
- operator: the body that recruits and sends the workers
- summaryMd: 2-4 plain sentences on what the programme is and its main conditions
- steps: how to take part, in order, one short sentence each

${SHARED_RULES}`

export const JOB_ORDER_SYSTEM_PROMPT = `You extract one overseas job order (a recruitment notice for Vietnamese workers going to work abroad) from one web page.

Return ONE JSON object with exactly these keys:
- isJobOrder: true only when the page recruits workers for a specific job abroad; false for news, exam schedules, result lists, forms and guides
- title: short title naming the job and place (no "HOT", emojis or slogans)
- country: ISO 3166-1 alpha-2 code of the country of work
- industry: sector or occupation
- location: city, prefecture or region of work
- openings: number of workers wanted
- salary: wage as stated, with currency and period
- minAge, maxAge: inclusive age limits as integers
- gender: "Nam", "Nữ" or "Nam và nữ"
- contractDuration: length of the contract
- employer: the foreign company or facility receiving the workers
- agencyName: the licensed Vietnamese company sending the workers, as named on the page; null when only the website itself is named
- deadline: last day to apply, as YYYY-MM-DD; null when the page gives only an interview date
- interviewDate: interview or selection date, as YYYY-MM-DD
- summary: 1-3 plain sentences on the work and main requirements, in your own words

${SHARED_RULES}
- Ignore other job orders the page lists as related items.`

export const laborProgramExtractionTask: LaborProgramExtractionTask = {
  systemPrompt: LABOR_PROGRAM_SYSTEM_PROMPT,
  parse: (json) => laborProgramExtractionSchema.parse(json),
}

export const jobOrderExtractionTask: JobOrderExtractionTask = {
  systemPrompt: JOB_ORDER_SYSTEM_PROMPT,
  parse: (json) => jobOrderExtractionSchema.parse(json),
}
