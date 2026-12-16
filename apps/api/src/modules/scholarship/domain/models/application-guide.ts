export const GuideOrigin = {
  /** Written by hand from the official pages and applicant guides in `sources` */
  CURATED: 'CURATED',
  /** Taken by the crawler from the scholarship's own source page */
  EXTRACTED: 'EXTRACTED',
  /** The usual admission route for the country, not specific to one school */
  GENERAL: 'GENERAL',
} as const

export type GuideOrigin = (typeof GuideOrigin)[keyof typeof GuideOrigin]

export interface GuideLink {
  label: string
  url: string
}

export interface GuideSource extends GuideLink {
  /** False for applicant blogs and other third-party guides */
  official: boolean
}

export interface ApplicationGuideStep {
  title: string
  detail: string
  /** When the step happens or how long it takes */
  duration: string | null
  cost: string | null
  tips: string[]
  link: GuideLink | null
}

export interface ApplicationGuideDocument {
  name: string
  note: string | null
  /** False when only some applicants need it */
  required: boolean
}

/** How to apply for one scholarship or program, step by step. */
export interface ApplicationGuide {
  origin: GuideOrigin
  /** The yearly application calendar in one sentence */
  timeline: string | null
  /** Portal or office the application is submitted to */
  applyAt: GuideLink | null
  steps: ApplicationGuideStep[]
  documents: ApplicationGuideDocument[]
  sources: GuideSource[]
  /** ISO date the guide was last checked against its sources */
  reviewedAt: string | null
}
