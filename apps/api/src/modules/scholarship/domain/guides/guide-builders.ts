import type {
  ApplicationGuideDocument,
  ApplicationGuideStep,
  GuideLink,
  GuideSource,
} from '@/modules/scholarship/domain/models/application-guide'

interface StepExtras {
  duration?: string
  cost?: string
  tips?: string[]
  link?: GuideLink
}

export function step(title: string, detail: string, extras: StepExtras = {}): ApplicationGuideStep {
  return {
    title,
    detail,
    duration: extras.duration ?? null,
    cost: extras.cost ?? null,
    tips: extras.tips ?? [],
    link: extras.link ?? null,
  }
}

export function doc(name: string, note: string | null = null): ApplicationGuideDocument {
  return { name, note, required: true }
}

/** A document only some applicants need. */
export function optionalDoc(name: string, note: string): ApplicationGuideDocument {
  return { name, note, required: false }
}

export function link(label: string, url: string): GuideLink {
  return { label, url }
}

export function official(label: string, url: string): GuideSource {
  return { label, url, official: true }
}

/** An applicant blog or listing site, shown as unofficial. */
export function unofficial(label: string, url: string): GuideSource {
  return { label, url, official: false }
}
