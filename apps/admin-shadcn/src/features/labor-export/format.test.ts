import { describe, expect, it } from 'vitest'

import { closingDate, formatAges, formatDay } from '@/features/labor-export/format'

import type { LaborJobOrder } from '@/features/labor-export/format'

describe('formatDay', () => {
  it('prints a calendar date without shifting the time zone', () => {
    expect(formatDay('2026-12-15')).toBe('15/12/2026')
    expect(formatDay(null)).toBe('—')
  })
})

describe('formatAges', () => {
  it('covers open and closed ranges', () => {
    expect(formatAges(18, 39)).toBe('18–39 tuổi')
    expect(formatAges(18, null)).toBe('Từ 18 tuổi')
    expect(formatAges(null, 35)).toBe('Đến 35 tuổi')
    expect(formatAges(null, null)).toBe('Không nêu')
  })
})

describe('closingDate', () => {
  const order = (deadline: string | null, interviewDate: string | null) =>
    ({ deadline, interviewDate }) as LaborJobOrder

  it('prefers the deadline, then the interview date', () => {
    expect(closingDate(order('2026-12-15', '2026-12-10'))).toEqual({
      label: 'Hạn nộp hồ sơ',
      value: '15/12/2026',
    })
    expect(closingDate(order(null, '2026-12-10'))?.label).toBe('Ngày thi tuyển')
    expect(closingDate(order(null, null))).toBeNull()
  })
})
