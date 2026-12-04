import type { components } from '@workspace/api-types'

export type Scholarship = components['schemas']['ScholarshipListItemDto']
export type Program = components['schemas']['ProgramListItemDto']
export type Eligibility = components['schemas']['EligibilityDto']
export type DegreeLevel = Program['degreeLevel']
export type FundingType = Scholarship['fundingType']
export type MatchCategory = NonNullable<Scholarship['matchCategory']>

export const DEGREE_LABELS: Record<DegreeLevel, string> = {
  BACHELOR: 'Bachelor',
  MASTER: 'Master',
  PHD: 'PhD',
  NON_DEGREE: 'Non-degree',
}

export const FUNDING_LABELS: Record<FundingType, string> = {
  FULL_RIDE: 'Full ride',
  FULL_TUITION: 'Full tuition',
  PARTIAL_TUITION: 'Partial tuition',
  STIPEND_ONLY: 'Stipend only',
}

/** Destinations offered in the country filter */
export const DESTINATION_CODES = [
  'TW',
  'HU',
  'KR',
  'JP',
  'CN',
  'SG',
  'DE',
  'SE',
  'FR',
  'NL',
  'AT',
  'GB',
  'US',
  'CA',
  'AU',
  'NZ',
] as const

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' })

export function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code
  } catch {
    return code
  }
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${Math.round(amount).toLocaleString('en-US')} ${currency}`
  }
}

export function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    // Application dates are calendar dates stored at UTC midnight
    timeZone: 'UTC',
  })
}

export function formatRequirements(eligibility: Eligibility): string {
  const parts: string[] = []
  if (eligibility.minGpa !== null) {
    parts.push(`GPA ${eligibility.minGpa}${eligibility.gpaScale ? `/${eligibility.gpaScale}` : ''}`)
  }
  if (eligibility.minIelts !== null) parts.push(`IELTS ${eligibility.minIelts}`)
  if (eligibility.minToefl !== null) parts.push(`TOEFL ${eligibility.minToefl}`)
  if (eligibility.minWorkExpYears) parts.push(`${eligibility.minWorkExpYears}y experience`)
  return parts.join(' · ')
}
