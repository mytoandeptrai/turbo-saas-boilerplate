import { describe, expect, it } from 'vitest'

import { formatAgeRange, formatVnd, parseSummary, parseVnd, quotaStatus } from './format'

describe('quotaStatus', () => {
  it('labels a ballot with its yearly places', () => {
    expect(quotaStatus({ status: 'BALLOT_SYSTEM', quotaPerYear: 1500 })).toEqual({
      label: 'Đang mở bốc thăm · 1,500 suất / năm',
      tone: 'warning',
    })
  })

  it('calls a closed capped pathway "Quota filled"', () => {
    expect(quotaStatus({ status: 'CLOSED', quotaPerYear: 200 }).label).toBe(
      'Đã hết suất · 200 suất / năm',
    )
    expect(quotaStatus({ status: 'CLOSED', quotaPerYear: null }).label).toBe('Đã đóng')
  })

  it('labels open and upcoming pathways', () => {
    expect(quotaStatus({ status: 'OPEN', quotaPerYear: null })).toEqual({
      label: 'Đang mở',
      tone: 'positive',
    })
    expect(quotaStatus({ status: 'UPCOMING', quotaPerYear: null }).label).toBe('Sắp mở')
  })
})

describe('formatAgeRange', () => {
  it('handles open bounds', () => {
    expect(formatAgeRange(18, 30)).toBe('18–30')
    expect(formatAgeRange(18, null)).toBe('18+')
    expect(formatAgeRange(null, 35)).toBe('Đến 35 tuổi')
    expect(formatAgeRange(null, null)).toBe('Không giới hạn tuổi')
  })
})

describe('vnd amounts', () => {
  it('formats with separators', () => {
    expect(formatVnd(87_500_000)).toBe('87,500,000 ₫')
  })

  it('parses typed amounts', () => {
    expect(parseVnd('150,000,000')).toBe(150_000_000)
    expect(parseVnd('150.000.000 đ')).toBe(150_000_000)
    expect(parseVnd('')).toBeUndefined()
    expect(parseVnd('abc')).toBeUndefined()
  })
})

describe('parseSummary', () => {
  it('splits headings, paragraphs and numbered steps', () => {
    const blocks = parseSummary(
      [
        'Stay up to 12 months.',
        '',
        '**Realistic steps**',
        '1. Register.',
        '2. Apply.',
        '',
        'No guarantee.',
      ].join('\n'),
    )
    expect(blocks).toEqual([
      { kind: 'paragraph', text: 'Stay up to 12 months.' },
      { kind: 'heading', text: 'Realistic steps' },
      { kind: 'steps', items: ['Register.', 'Apply.'] },
      { kind: 'paragraph', text: 'No guarantee.' },
    ])
  })
})
