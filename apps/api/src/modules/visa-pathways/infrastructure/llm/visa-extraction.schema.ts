import { z } from 'zod'

import { VisaCategory } from '@/modules/visa-pathways/domain/enums/visa-category.enum'
import { VisaPathwayStatus } from '@/modules/visa-pathways/domain/enums/visa-pathway-status.enum'

import type { VisaExtractionTask } from '@/modules/visa-pathways/application/ports/visa-extraction.port'

const nullable = <T extends z.ZodTypeAny>(schema: T) =>
  schema.nullish().transform((value) => value ?? null)
const text = nullable(z.string().trim().min(1))
const age = nullable(z.number().int().min(0).max(120))

export const visaExtractionSchema = z.object({
  // Identity may be missing: a seed page already carries its own
  country: nullable(
    z
      .string()
      .trim()
      .length(2)
      .transform((value) => value.toUpperCase()),
  ),
  visaSubclass: text,
  category: nullable(z.enum(Object.values(VisaCategory) as [VisaCategory, ...VisaCategory[]])),
  minAge: age,
  maxAge: age,
  educationMin: text,
  englishRequirement: text,
  financialProofAmount: nullable(z.number().nonnegative()),
  financialProofCurrency: nullable(
    z
      .string()
      .trim()
      .length(3)
      .transform((value) => value.toUpperCase()),
  ),
  financialProofAlternative: text,
  quotaPerYear: nullable(z.number().int().positive()),
  status: nullable(
    z.enum(Object.values(VisaPathwayStatus) as [VisaPathwayStatus, ...VisaPathwayStatus[]]),
  ),
  summaryMd: text,
  processingSteps: z
    .array(z.string().trim().min(1))
    .nullish()
    .transform((value) => value ?? []),
})

export const VISA_EXTRACTION_SYSTEM_PROMPT = `You extract visa pathway data from official government immigration pages for Vietnamese applicants.

Return ONE JSON object with exactly these keys:
- country: ISO 3166-1 alpha-2 code of the country issuing the visa
- visaSubclass: official visa name, with its subclass number when it has one
- category: one of WORKING_HOLIDAY, SKILLED_WORKER, JOB_SEEKER, INVESTMENT, GRADUATE_WORK
- minAge, maxAge: inclusive age limits as integers
- educationMin: minimum education requirement, in the page's own words (short)
- englishRequirement: English test requirement, naming IELTS and/or PTE scores when the page gives them (e.g. "IELTS 4.5+ or PTE 30+")
- financialProofAmount, financialProofCurrency: minimum proof of funds and its ISO 4217 currency
- financialProofAlternative: what the page accepts instead of the applicant's own funds (e.g. a sponsor's declaration of commitment), in a few words
- quotaPerYear: yearly cap on places for Vietnamese citizens
- status: one of OPEN, CLOSED, UPCOMING, BALLOT_SYSTEM (BALLOT_SYSTEM when places are allocated by a ballot or random draw)
- summaryMd: 2-4 plain sentences in Markdown on what the visa allows and its main conditions
- processingSteps: the application steps in order, one short sentence each

Rules:
- Use only what the page states. Never guess or use outside knowledge.
- Use null for any value the page does not state, and [] when it lists no steps.
- When the page covers several nationalities, report the values that apply to Vietnam.
- Numbers are plain JSON numbers without separators or currency symbols.
- Answer with the JSON object only.`

export const visaExtractionTask: VisaExtractionTask = {
  systemPrompt: VISA_EXTRACTION_SYSTEM_PROMPT,
  parse: (json) => visaExtractionSchema.parse(json),
}
