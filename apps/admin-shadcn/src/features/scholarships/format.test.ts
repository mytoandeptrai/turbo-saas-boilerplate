import { describe, expect, it } from 'vitest'

import {
  countryName,
  formatDate,
  formatFields,
  formatMatchReason,
  formatMoney,
  formatRequirements,
} from './format'

describe('formatRequirements', () => {
  it('lists every stated threshold with the GPA scale', () => {
    expect(
      formatRequirements({
        minGpa: 3.2,
        gpaScale: 4,
        minIelts: 6.5,
        minToefl: 85,
        minWorkExpYears: 2,
        valuesWorkExperience: false,
        maxAge: 35,
      }),
    ).toBe('GPA 3.2/4 · IELTS 6.5 · TOEFL 85 · 2 năm kinh nghiệm · Tối đa 35 tuổi')
  })

  it('is empty when the source states no requirement', () => {
    expect(
      formatRequirements({
        minGpa: null,
        gpaScale: null,
        minIelts: null,
        minToefl: null,
        minWorkExpYears: null,
        valuesWorkExperience: false,
        maxAge: null,
      }),
    ).toBe('')
  })
})

describe('formatMoney', () => {
  it('formats whole amounts in the given currency', () => {
    expect(formatMoney(15_000, 'TWD')).toBe('NT$15,000')
  })

  it('falls back to the raw code for an unknown currency', () => {
    expect(formatMoney(1200.4, 'not-a-currency')).toBe('1,200 not-a-currency')
  })
})

describe('formatDate', () => {
  it('shows a dash when there is no date', () => {
    expect(formatDate(null)).toBe('—')
  })
})

describe('countryName', () => {
  it('resolves ISO codes and keeps unknown input as is', () => {
    expect(countryName('TW')).toBe('Đài Loan')
    expect(countryName('not a code')).toBe('not a code')
  })
})

describe('formatFields', () => {
  it('names each field the scholarship is limited to', () => {
    expect(formatFields(['IT', 'LAW'])).toBe('Công nghệ thông tin, Luật')
  })

  it('reads an empty list as open to every field', () => {
    expect(formatFields([])).toBe('Mọi ngành')
  })
})

describe('formatMatchReason', () => {
  it('says what a missed work experience requirement asks for', () => {
    expect(
      formatMatchReason({
        criterion: 'WORK_EXPERIENCE',
        status: 'MISSING',
        required: 2,
        actual: 1,
      }),
    ).toBe('Kinh nghiệm: chưa đủ (cần 2 năm, bạn có 1 năm)')
  })

  it('reports valued experience as an advantage', () => {
    expect(
      formatMatchReason({
        criterion: 'WORK_EXPERIENCE',
        status: 'ADVANTAGE',
        required: null,
        actual: 5,
      }),
    ).toBe('Kinh nghiệm: học bổng coi trọng kinh nghiệm, bạn có 5 năm')
  })

  it('compares a language score with the requirement', () => {
    expect(
      formatMatchReason({ criterion: 'TOEFL', status: 'CLOSE', required: 90, actual: 86 }),
    ).toBe('TOEFL: gần đạt (cần 90, bạn có 86)')
  })
})
