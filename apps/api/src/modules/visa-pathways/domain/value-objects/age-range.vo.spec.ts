import { describe, expect, it } from 'vitest'

import { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'

describe('ageRange value object', () => {
  it('includes both bounds', () => {
    const range = AgeRange.create(18, 30)
    expect(range.includes(18)).toBe(true)
    expect(range.includes(30)).toBe(true)
    expect(range.includes(17)).toBe(false)
    expect(range.includes(31)).toBe(false)
  })

  it('treats a missing bound as open', () => {
    expect(AgeRange.create(null, 35).includes(5)).toBe(true)
    expect(AgeRange.create(18, null).includes(70)).toBe(true)
  })

  it('reports the years left before the upper limit', () => {
    expect(AgeRange.create(18, 30).yearsLeft(27)).toBe(3)
    expect(AgeRange.create(18, null).yearsLeft(27)).toBeNull()
  })

  it('evaluates an applicant age', () => {
    const range = AgeRange.create(18, 30)
    expect(range.evaluate(25)).toBe('MET')
    expect(range.evaluate(31)).toBe('NOT_MET')
    expect(range.evaluate(undefined)).toBe('UNKNOWN')
    expect(AgeRange.create(null, null).evaluate(undefined)).toBe('MET')
  })

  it('rejects an inverted or invalid range', () => {
    expect(() => AgeRange.create(31, 30)).toThrow('above maximum')
    expect(() => AgeRange.create(-1, 30)).toThrow('non-negative integer')
    expect(() => AgeRange.create(18.5, 30)).toThrow('non-negative integer')
  })
})
