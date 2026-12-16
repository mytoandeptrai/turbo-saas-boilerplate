import type { components } from '@workspace/api-types'

export type VisaPathway = components['schemas']['VisaPathwayDto']
export type VisaAssessment = NonNullable<VisaPathway['assessment']>
export type VisaCategory = VisaPathway['category']
export type VisaStatus = VisaPathway['status']
export type Verdict = VisaAssessment['verdict']
export type CriterionResult = VisaAssessment['criteria']['age']
export type EducationLevel = NonNullable<
  components['schemas']['MatchVisaPathwaysRequestDto']['educationLevel']
>

export type Tone = 'positive' | 'warning' | 'muted' | 'critical' | 'neutral'

export const MIN_AGE = 18
export const MAX_AGE = 45

export const VISA_COUNTRY_CODES = ['AU', 'NZ', 'DE', 'CA', 'US', 'JP', 'GB'] as const

export const IELTS_BANDS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8] as const

export const CATEGORY_LABELS: Record<VisaCategory, string> = {
  WORKING_HOLIDAY: 'Lao động kết hợp kỳ nghỉ',
  SKILLED_WORKER: 'Lao động tay nghề',
  JOB_SEEKER: 'Tìm việc',
  INVESTMENT: 'Đầu tư',
  GRADUATE_WORK: 'Làm việc sau tốt nghiệp',
}

export const EDUCATION_LABELS: Record<EducationLevel, string> = {
  HIGH_SCHOOL: 'Trung học phổ thông',
  VOCATIONAL: 'Cao đẳng / nghề (từ 2 năm)',
  BACHELOR: 'Đại học',
  MASTER: 'Thạc sĩ',
  PHD: 'Tiến sĩ',
}

export const VERDICTS: Record<Verdict, { label: string; tone: Tone }> = {
  ELIGIBLE: { label: 'Bạn đủ điều kiện', tone: 'positive' },
  ELIGIBLE_BALLOT: { label: 'Đủ điều kiện · chờ bốc thăm', tone: 'warning' },
  ELIGIBLE_NOT_OPEN: { label: 'Đủ điều kiện · chưa mở', tone: 'muted' },
  NEEDS_REVIEW: { label: 'Cần kiểm tra thêm', tone: 'neutral' },
  NOT_ELIGIBLE: { label: 'Chưa đủ điều kiện', tone: 'critical' },
}

export const CRITERIA: { key: keyof VisaAssessment['criteria']; label: string }[] = [
  { key: 'age', label: 'Độ tuổi' },
  { key: 'education', label: 'Học vấn' },
  { key: 'english', label: 'Tiếng Anh' },
  { key: 'funds', label: 'Chứng minh tài chính' },
]

/** What the quota means for an applicant today. */
export function quotaStatus(pathway: Pick<VisaPathway, 'status' | 'quotaPerYear'>): {
  label: string
  tone: Tone
} {
  const places =
    pathway.quotaPerYear === null
      ? ''
      : ` · ${pathway.quotaPerYear.toLocaleString('en-US')} suất / năm`
  switch (pathway.status) {
    case 'BALLOT_SYSTEM': {
      return { label: `Đang mở bốc thăm${places}`, tone: 'warning' }
    }
    case 'CLOSED': {
      return {
        label: pathway.quotaPerYear === null ? 'Đã đóng' : `Đã hết suất${places}`,
        tone: 'critical',
      }
    }
    case 'UPCOMING': {
      return { label: `Sắp mở${places}`, tone: 'muted' }
    }
    default: {
      return { label: `Đang mở${places}`, tone: 'positive' }
    }
  }
}

export function formatAgeRange(minAge: number | null, maxAge: number | null): string {
  if (minAge !== null && maxAge !== null) return `${minAge}–${maxAge}`
  if (minAge !== null) return `${minAge}+`
  if (maxAge !== null) return `Đến ${maxAge} tuổi`
  return 'Không giới hạn tuổi'
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ₫`
}

/** Reads a VND amount typed with separators, e.g. "150,000,000". */
export function parseVnd(input: string): number | undefined {
  const digits = input.replaceAll(/\D/g, '')
  return digits === '' ? undefined : Number(digits)
}

export type SummaryBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'steps'; items: string[] }

/** Splits the pathway summary (headings, paragraphs, numbered steps) into blocks. */
export function parseSummary(markdown: string): SummaryBlock[] {
  const blocks: SummaryBlock[] = []
  for (const raw of markdown.split('\n')) {
    const line = raw.trim()
    if (!line) continue
    const heading = /^\*\*(.+)\*\*$/.exec(line)
    const step = /^(?:\d+\.|[-*])\s+(.+)$/.exec(line)
    const last = blocks.at(-1)
    if (heading) {
      blocks.push({ kind: 'heading', text: heading[1]! })
    } else if (step) {
      if (last?.kind === 'steps') last.items.push(step[1]!)
      else blocks.push({ kind: 'steps', items: [step[1]!] })
    } else {
      blocks.push({ kind: 'paragraph', text: line })
    }
  }
  return blocks
}
