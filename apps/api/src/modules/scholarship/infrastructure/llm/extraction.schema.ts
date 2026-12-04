import { z } from 'zod'

import { DegreeLevel } from '@/modules/scholarship/domain/enums/degree-level.enum'
import { FieldOfStudy } from '@/modules/scholarship/domain/enums/field-of-study.enum'
import { FundingType } from '@/modules/scholarship/domain/enums/funding-type.enum'
import { IntakeSemester } from '@/modules/scholarship/domain/enums/intake-semester.enum'
import { ScholarshipProvider } from '@/modules/scholarship/domain/enums/scholarship-provider.enum'

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'must be a real date')

/** A benefit the page does not mention is treated as not covered. */
const benefit = z
  .boolean()
  .nullish()
  .transform((value) => value ?? false)

const guideText = z.string().trim().min(1).max(600)

const applicationGuideSchema = z.object({
  timeline: guideText.nullish().transform((value) => value ?? null),
  // A malformed link is dropped without discarding the steps around it
  applyUrl: z.unknown().transform((value) => {
    const url = z.url({ protocol: /^https?$/ }).safeParse(value)
    return url.success ? url.data : null
  }),
  steps: z
    .array(z.object({ title: guideText, detail: guideText }))
    .min(1)
    .max(12),
  documents: z
    .array(
      z.object({
        name: guideText,
        note: guideText.nullish().transform((value) => value ?? null),
      }),
    )
    .max(20)
    .nullish()
    .transform((value) => value ?? []),
})

/** A guide the model got wrong is dropped rather than failing the whole page. */
const applicationGuide = z.unknown().transform((value) => {
  const guide = applicationGuideSchema.safeParse(value)
  return guide.success ? guide.data : null
})

const extractedScholarshipSchema = z
  .object({
    title: z.string().trim().min(3).max(300),
    provider: z.enum(ScholarshipProvider),
    countryCode: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, 'must be an ISO 3166-1 alpha-2 code'),
    description: z.string().trim().max(2000).nullable().default(null),
    fundingType: z.enum(FundingType),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, 'must be an ISO 4217 code'),
    degreeLevels: z.array(z.enum(DegreeLevel)).default([]),
    fieldsOfStudy: z
      .array(z.enum(FieldOfStudy))
      .nullish()
      .transform((value) => [...new Set(value ?? [])]),
    applicationGuide,
    coversTuition: benefit,
    tuitionCoveragePercent: z.number().min(0).max(100).nullish(),
    annualTuitionWaiverCap: z.number().positive().nullable().default(null),
    coversAccommodation: benefit,
    monthlyStipendAmount: z.number().nonnegative().nullable().default(null),
    monthlyStipendByDegree: z
      .partialRecord(z.enum(DegreeLevel), z.number().nonnegative())
      .nullish()
      .transform((value) => value ?? {}),
    coversHealthInsurance: benefit,
    coversAirfare: benefit,
    applicationStart: isoDate.nullable().default(null),
    deadline: isoDate.nullable().default(null),
    intakeYear: z.number().int().min(2000).max(2100).nullable().default(null),
    intakeSemester: z.enum(IntakeSemester).nullable().default(null),
    requiresNomination: benefit,
    minGpa: z.number().nonnegative().nullable().default(null),
    gpaScale: z
      .union([z.literal(4), z.literal(10)])
      .nullable()
      .default(null),
    minIelts: z.number().min(0).max(9).nullable().default(null),
    minToefl: z.number().int().min(0).max(120).nullable().default(null),
    minWorkExpYears: z.number().min(0).max(40).nullable().default(null),
    valuesWorkExperience: benefit,
    maxAge: z.number().int().min(15).max(80).nullable().default(null),
  })
  .transform((value) => ({
    ...value,
    // Without a stated share, tuition is either waived or it is not
    tuitionCoveragePercent: value.tuitionCoveragePercent ?? (value.coversTuition ? 100 : 0),
    // Models often report a percentage requirement verbatim ("80%")
    ...(value.minGpa !== null &&
      value.minGpa > 10 &&
      value.minGpa <= 100 && { minGpa: value.minGpa / 10, gpaScale: 10 as const }),
  }))
  .refine((value) => value.minGpa === null || value.gpaScale !== null, {
    path: ['gpaScale'],
    message: 'is required when minGpa is set',
  })
  .refine(
    (value) => value.minGpa === null || value.gpaScale === null || value.minGpa <= value.gpaScale,
    { path: ['minGpa'], message: 'must not exceed gpaScale' },
  )

export const extractionSchema = z.object({
  scholarships: z.array(extractedScholarshipSchema).max(25),
})

export const EXTRACTION_SYSTEM_PROMPT = `You extract scholarship data from web pages for a study-abroad cost comparison tool.

Return ONLY a JSON object of the form {"scholarships": [...]}. Each item has exactly these fields:
- title: string, official scholarship name without the year
- provider: "GOVERNMENT" | "UNIVERSITY" | "NGO" | "PRIVATE" (who funds it)
- countryCode: ISO 3166-1 alpha-2 code of the country where the student studies, e.g. "TW"
- description: string | null, at most 2 sentences
- fundingType: "FULL_RIDE" (tuition and living costs) | "FULL_TUITION" (all tuition, no living costs) | "PARTIAL_TUITION" | "STIPEND_ONLY" (living allowance, no tuition)
- currency: ISO 4217 code of the monetary amounts, e.g. "TWD"; never null, use the host country's currency when the page states no amounts
- degreeLevels: array of "BACHELOR" | "MASTER" | "PHD" | "NON_DEGREE"
- fieldsOfStudy: array of "IT" (computing, data, AI) | "ENGINEERING" | "BUSINESS" (management, economics, finance) | "NATURAL_SCIENCES" (physics, chemistry, biology, mathematics) | "HEALTH" (medicine, pharmacy, nursing, public health) | "SOCIAL_SCIENCES" (humanities, languages, politics, development studies) | "ARTS" (art, design, music, architecture) | "LAW" | "EDUCATION" | "AGRICULTURE_ENVIRONMENT"; the fields the scholarship is limited to; [] when it is open to all or most fields or the page does not say
- applicationGuide: object | null, how to apply as the page describes it, written in Vietnamese; null when the page does not explain the application process. Fields:
  - timeline: string | null, one Vietnamese sentence on when applications open, close and results are announced
  - applyUrl: string | null, the URL of the application portal or form given on the page
  - steps: array of {"title": string, "detail": string} in the order an applicant follows them, at most 8, each detail 1-3 Vietnamese sentences with the concrete action
  - documents: array of {"name": string, "note": string | null}, the documents applicants must prepare, names in Vietnamese with the original term in brackets when useful
- coversTuition: boolean
- tuitionCoveragePercent: number 0-100, share of tuition waived (100 when fully waived or waived up to a fixed cap, 0 when not covered)
- annualTuitionWaiverCap: number | null, the most tuition waived per year in "currency" when the page states a cap; a cap per semester counts twice (two semesters a year); null when there is no cap
- coversAccommodation: boolean
- monthlyStipendAmount: number | null, monthly living allowance in "currency"; convert yearly amounts to monthly
- monthlyStipendByDegree: object keyed by "BACHELOR" | "MASTER" | "PHD" | "NON_DEGREE" with the monthly allowance in "currency" for each degree level the page gives a separate amount for; {} when the allowance is the same for all; when amounts differ, monthlyStipendAmount is the lowest of them
- coversHealthInsurance: boolean
- coversAirfare: boolean
- applicationStart: "YYYY-MM-DD" | null
- deadline: "YYYY-MM-DD" | null, the application deadline
- intakeYear: number | null, year the studies start
- intakeSemester: "FALL" | "SPRING" | null
- requiresNomination: boolean, true when applicants must be nominated by an embassy, government or home university
- minGpa: number | null, minimum GPA required
- gpaScale: 4 | 10 | null, the scale minGpa is on; convert percentages to the 10-point scale (80% is minGpa 8, gpaScale 10); when several scales are given, report the 4-point one
- minIelts: number | null, minimum overall IELTS band
- minToefl: number | null, minimum TOEFL iBT score
- minWorkExpYears: number | null, years of work experience applicants must have; convert hours at 2,000 per year (3,000 hours is 1.5)
- valuesWorkExperience: boolean, true when the page says work or professional experience is required, preferred or part of the selection criteria
- maxAge: number | null, oldest age an applicant may be; null when the limit differs by degree level or the page states none

Rules:
- Use only facts stated on the page. Use null for anything the page does not state; never guess amounts or dates.
- Boolean fields are never null: use false when the page does not state the benefit or requirement.
- When one benefit differs by degree level, report the amount for the lowest degree level listed.
- A page describing one scholarship yields one item. A page listing several distinct scholarships yields one item each.
- A page that is not about a specific scholarship (tips, lists of links, news) yields {"scholarships": []}.`
