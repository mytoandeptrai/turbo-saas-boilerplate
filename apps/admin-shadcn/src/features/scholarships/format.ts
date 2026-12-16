import type { components } from '@workspace/api-types'

export type Scholarship = components['schemas']['ScholarshipListItemDto']
export type Program = components['schemas']['ProgramListItemDto']
export type Eligibility = components['schemas']['EligibilityDto']
export type DegreeLevel = Program['degreeLevel']
export type FundingType = Scholarship['fundingType']
export type FieldOfStudy = NonNullable<Program['fieldOfStudy']>
export type MatchCategory = NonNullable<Scholarship['matchCategory']>

export const DEGREE_LABELS: Record<DegreeLevel, string> = {
  BACHELOR: 'Đại học',
  MASTER: 'Thạc sĩ',
  PHD: 'Tiến sĩ',
  NON_DEGREE: 'Không cấp bằng',
}

export const FIELD_LABELS: Record<FieldOfStudy, string> = {
  IT: 'Công nghệ thông tin',
  ENGINEERING: 'Kỹ thuật',
  BUSINESS: 'Kinh doanh, kinh tế',
  NATURAL_SCIENCES: 'Khoa học tự nhiên',
  HEALTH: 'Y dược, sức khoẻ',
  SOCIAL_SCIENCES: 'Xã hội, nhân văn',
  ARTS: 'Nghệ thuật, thiết kế',
  LAW: 'Luật',
  EDUCATION: 'Giáo dục',
  AGRICULTURE_ENVIRONMENT: 'Nông nghiệp, môi trường',
}

/** A scholarship with no listed field is open to every field. */
export function formatFields(fields: FieldOfStudy[] | undefined): string {
  // A page cached before the API listed fields carries none
  return fields && fields.length > 0
    ? fields.map((field) => FIELD_LABELS[field]).join(', ')
    : 'Mọi ngành'
}

export const FUNDING_LABELS: Record<FundingType, string> = {
  FULL_RIDE: 'Toàn phần',
  FULL_TUITION: 'Toàn bộ học phí',
  PARTIAL_TUITION: 'Một phần học phí',
  STIPEND_ONLY: 'Chỉ sinh hoạt phí',
}

export const PROVIDER_LABELS: Record<Scholarship['provider'], string> = {
  GOVERNMENT: 'Chính phủ',
  UNIVERSITY: 'Trường đại học',
  NGO: 'Tổ chức phi chính phủ',
  PRIVATE: 'Tư nhân',
}

export const SEMESTER_LABELS: Record<NonNullable<Scholarship['intakeSemester']>, string> = {
  FALL: 'Kỳ thu',
  SPRING: 'Kỳ xuân',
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

const regionNames = new Intl.DisplayNames(['vi'], { type: 'region' })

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
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    // Application dates are calendar dates stored at UTC midnight
    timeZone: 'UTC',
  })
}

export type MatchReason = Scholarship['matchReasons'][number]

const CRITERION_LABELS: Record<MatchReason['criterion'], string> = {
  GPA: 'GPA',
  IELTS: 'IELTS',
  TOEFL: 'TOEFL',
  WORK_EXPERIENCE: 'Kinh nghiệm',
  AGE: 'Độ tuổi',
}

/** One line saying how the student's value compares with what a scholarship asks for. */
export function formatMatchReason(reason: MatchReason): string {
  if (reason.criterion === 'AGE') {
    const verdict = reason.status === 'MET' ? 'đạt' : 'quá giới hạn'
    return `Độ tuổi: ${verdict} (tối đa ${reason.required} tuổi, bạn ${reason.actual} tuổi)`
  }
  const isExperience = reason.criterion === 'WORK_EXPERIENCE'
  const unit = isExperience ? ' năm' : ''
  const label = CRITERION_LABELS[reason.criterion]
  if (reason.status === 'ADVANTAGE') {
    return `${label}: học bổng coi trọng kinh nghiệm, bạn có ${reason.actual} năm`
  }
  const required = `${reason.required}${unit}`
  const actual = `${reason.actual}${unit}`
  if (reason.status === 'MET') return `${label}: đạt (cần ${required}, bạn có ${actual})`
  if (reason.status === 'CLOSE') return `${label}: gần đạt (cần ${required}, bạn có ${actual})`
  return isExperience
    ? `${label}: chưa đủ (cần ${required}, bạn có ${actual})`
    : `${label}: chưa đạt (cần ${required}, bạn có ${actual})`
}

export function formatRequirements(eligibility: Eligibility): string {
  const parts: string[] = []
  if (eligibility.minGpa !== null) {
    parts.push(`GPA ${eligibility.minGpa}${eligibility.gpaScale ? `/${eligibility.gpaScale}` : ''}`)
  }
  if (eligibility.minIelts !== null) parts.push(`IELTS ${eligibility.minIelts}`)
  if (eligibility.minToefl !== null) parts.push(`TOEFL ${eligibility.minToefl}`)
  if (eligibility.minWorkExpYears) parts.push(`${eligibility.minWorkExpYears} năm kinh nghiệm`)
  else if (eligibility.valuesWorkExperience) parts.push('Ưu tiên kinh nghiệm')
  // An API deployed before the age limit existed omits the field
  if (typeof eligibility.maxAge === 'number') parts.push(`Tối đa ${eligibility.maxAge} tuổi`)
  return parts.join(' · ')
}
