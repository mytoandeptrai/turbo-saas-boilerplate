import type { components } from '@workspace/api-types'

export type LaborProgram = components['schemas']['LaborProgramDto']
export type LaborJobOrder = components['schemas']['LaborJobOrderDto']
export type LaborAgency = components['schemas']['LaborAgencyDto']
export type AgencyCheck = LaborJobOrder['agencyCheck']['check']

export type Tone = 'positive' | 'warning' | 'critical' | 'neutral'

/** Countries offered in the job-order filter */
export const LABOR_COUNTRY_CODES = ['JP', 'KR', 'TW', 'DE'] as const

export const PROGRAM_TYPE_LABELS: Record<LaborProgram['programType'], string> = {
  GOVERNMENT: 'Chương trình nhà nước',
  PRIVATE: 'Qua doanh nghiệp dịch vụ',
}

export const SOURCE_TYPES: Record<LaborJobOrder['sourceType'], { label: string; tone: Tone }> = {
  OFFICIAL: { label: 'Nguồn cơ quan nhà nước', tone: 'positive' },
  THIRD_PARTY: { label: 'Nguồn bên thứ ba, chưa kiểm chứng', tone: 'warning' },
}

export const AGENCY_STATUSES: Record<LaborAgency['status'], { label: string; tone: Tone }> = {
  LISTED: { label: 'Đang có trong danh sách', tone: 'positive' },
  REMOVED: { label: 'Đã bị xoá khỏi danh sách', tone: 'critical' },
}

/** What the comparison of an order's sending organisation with the OTIT list tells the reader. */
export const AGENCY_CHECKS: Record<AgencyCheck, { label: string; tone: Tone; detail: string }> = {
  STATE_BODY: {
    label: 'Do cơ quan nhà nước tuyển',
    tone: 'positive',
    detail: 'Thông báo do đơn vị sự nghiệp của nhà nước đăng và trực tiếp tuyển chọn.',
  },
  LISTED: {
    label: 'Có trong danh sách OTIT',
    tone: 'positive',
    detail:
      'Tên đơn vị phái cử trùng với một tổ chức trong danh sách được Nhật Bản công nhận. Việc trùng tên không xác nhận đơn hàng này là thật.',
  },
  REMOVED: {
    label: 'Đã bị xoá khỏi danh sách OTIT',
    tone: 'critical',
    detail: 'Tên đơn vị phái cử trùng với một tổ chức đã bị xoá khỏi danh sách của Nhật Bản.',
  },
  NOT_FOUND: {
    label: 'Không thấy trong danh sách OTIT',
    tone: 'warning',
    detail:
      'Không tìm thấy tên này trong danh sách tổ chức phái cử thực tập sinh sang Nhật. Tên có thể được viết khác, hoặc đơn hàng thuộc diện khác (kỹ năng đặc định, kỹ sư).',
  },
  UNAVAILABLE: {
    label: 'Chưa đối chiếu được giấy phép',
    tone: 'neutral',
    detail:
      'Trang gốc không nêu tên doanh nghiệp phái cử, hoặc chúng tôi chưa có danh sách chính thức cho thị trường này.',
  },
}

const regionNames = new Intl.DisplayNames(['vi'], { type: 'region' })

export function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code
  } catch {
    return code
  }
}

/** Calendar date `YYYY-MM-DD` as `DD/MM/YYYY`. */
export function formatDay(value: string | null): string {
  if (!value) return '—'
  const [year, month, day] = value.slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export function formatAges(minAge: number | null, maxAge: number | null): string {
  if (minAge !== null && maxAge !== null) return `${minAge}–${maxAge} tuổi`
  if (minAge !== null) return `Từ ${minAge} tuổi`
  if (maxAge !== null) return `Đến ${maxAge} tuổi`
  return 'Không nêu'
}

/** The date an order closes on and what that date is. */
export function closingDate(order: LaborJobOrder): { label: string; value: string } | null {
  if (order.deadline) return { label: 'Hạn nộp hồ sơ', value: formatDay(order.deadline) }
  if (order.interviewDate) return { label: 'Ngày thi tuyển', value: formatDay(order.interviewDate) }
  return null
}
