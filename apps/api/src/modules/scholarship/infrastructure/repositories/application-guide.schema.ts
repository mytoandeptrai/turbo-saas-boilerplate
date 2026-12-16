import { z } from 'zod'

import { GuideOrigin } from '@/modules/scholarship/domain/models/application-guide'

import type { ApplicationGuide } from '@/modules/scholarship/domain/models/application-guide'

const text = z.string().trim().min(1)
const optionalText = text.nullish().transform((value) => value ?? null)
// Guide links are rendered as anchors, so only web URLs are let through
const webUrl = z.url({ protocol: /^https?$/ })
const link = z.object({ label: text, url: webUrl })

const applicationGuideSchema = z.object({
  origin: z.enum(GuideOrigin),
  timeline: optionalText,
  applyAt: link.nullish().transform((value) => value ?? null),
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
  sources: z.array(link.extend({ official: z.boolean() })).default([]),
  reviewedAt: optionalText,
})

/** The stored guide, or null when the row has none or it is malformed. */
export function parseApplicationGuide(value: unknown): ApplicationGuide | null {
  const parsed = applicationGuideSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}
