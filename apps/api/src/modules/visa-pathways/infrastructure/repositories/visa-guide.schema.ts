import { z } from 'zod'

import type { VisaGuide } from '@/modules/visa-pathways/domain/models/visa-guide'

const text = z.string().trim().min(1)
const optionalText = text.nullish().transform((value) => value ?? null)
// Guide links are rendered as anchors, so only web URLs are let through
const webUrl = z.url({ protocol: /^https?$/ })
const link = z.object({ label: text, url: webUrl })

const visaGuideSchema = z.object({
  fee: optionalText,
  processingTime: optionalText,
  steps: z
    .array(
      z.object({
        title: text,
        detail: text,
        duration: optionalText,
        cost: optionalText,
        tips: z.array(text).default([]),
        link: link.nullish().transform((value) => value ?? null),
      }),
    )
    .min(1),
  documents: z
    .array(z.object({ name: text, note: optionalText, required: z.boolean().default(true) }))
    .default([]),
  forms: z
    .array(
      z.object({
        name: text,
        where: text,
        url: webUrl.nullish().transform((value) => value ?? null),
        sections: z.array(z.object({ section: text, guidance: text })).default([]),
      }),
    )
    .default([]),
  sources: z.array(link).default([]),
  reviewedAt: text,
})

/** The stored guide, or null when the row has none or it is malformed. */
export function parseVisaGuide(value: unknown): VisaGuide | null {
  const parsed = visaGuideSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
