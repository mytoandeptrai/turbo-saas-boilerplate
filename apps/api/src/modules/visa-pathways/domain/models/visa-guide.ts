export interface VisaGuideLink {
  label: string
  url: string
}

export interface VisaGuideStep {
  title: string
  detail: string
  /** How long the step usually takes, in the authority's own terms */
  duration: string | null
  cost: string | null
  /** Practical cautions for this step */
  tips: string[]
  link: VisaGuideLink | null
}

export interface VisaGuideDocument {
  name: string
  note: string | null
  /** False when the authority only asks for it in some cases */
  required: boolean
}

export interface VisaGuideFormSection {
  section: string
  guidance: string
}

export interface VisaGuideForm {
  name: string
  /** Portal or office the form is filled in at */
  where: string
  url: string | null
  sections: VisaGuideFormSection[]
}

/** A reviewed, step-by-step walkthrough of one visa application. */
export interface VisaGuide {
  fee: string | null
  processingTime: string | null
  steps: VisaGuideStep[]
  documents: VisaGuideDocument[]
  forms: VisaGuideForm[]
  /** Official pages the guide was written from */
  sources: VisaGuideLink[]
  /** ISO date the guide was last checked against its sources */
  reviewedAt: string
}
