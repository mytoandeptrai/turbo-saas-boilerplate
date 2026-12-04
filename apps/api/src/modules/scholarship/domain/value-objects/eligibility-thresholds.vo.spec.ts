import { describe, expect, it } from 'vitest'

import { MatchCategory } from '@/modules/scholarship/domain/enums/match-category.enum'
import { EligibilityThresholds } from '@/modules/scholarship/domain/value-objects/eligibility-thresholds.vo'

describe('eligibilityThresholds value object', () => {
  const thresholds = EligibilityThresholds.create({ minGpa: 3, gpaScale: 4, minIelts: 6.5 })

  describe('match', () => {
    it('is SAFETY when the profile meets every threshold exactly', () => {
      expect(thresholds.match({ gpa: 3, gpaScale: 4, ielts: 6.5 })).toBe(MatchCategory.SAFETY)
    })

    it('is SAFETY when the profile exceeds every threshold', () => {
      expect(thresholds.match({ gpa: 3.8, gpaScale: 4, ielts: 8 })).toBe(MatchCategory.SAFETY)
    })

    it('compares GPAs across the 10-point and 4-point scales', () => {
      // 7.5/10 equals 3.0/4
      expect(thresholds.match({ gpa: 7.5, gpaScale: 10 })).toBe(MatchCategory.SAFETY)
      // 7.0/10 is exactly 5% of the scale below 3.0/4
      expect(thresholds.match({ gpa: 7, gpaScale: 10 })).toBe(MatchCategory.TARGET)
      expect(thresholds.match({ gpa: 6.9, gpaScale: 10 })).toBe(MatchCategory.REACH)
    })

    it('is TARGET when the GPA is within 0.2 on the 4-point scale', () => {
      expect(thresholds.match({ gpa: 2.8, gpaScale: 4, ielts: 7 })).toBe(MatchCategory.TARGET)
    })

    it('is REACH when the GPA is more than 0.2 below on the 4-point scale', () => {
      expect(thresholds.match({ gpa: 2.7, gpaScale: 4, ielts: 7 })).toBe(MatchCategory.REACH)
    })

    it('is TARGET when IELTS is half a band below', () => {
      expect(thresholds.match({ gpa: 3.5, gpaScale: 4, ielts: 6 })).toBe(MatchCategory.TARGET)
    })

    it('is REACH when IELTS is a full band below', () => {
      expect(thresholds.match({ gpa: 3.5, gpaScale: 4, ielts: 5.5 })).toBe(MatchCategory.REACH)
    })

    it('takes the worst category across criteria', () => {
      expect(thresholds.match({ gpa: 2.8, gpaScale: 4, ielts: 5 })).toBe(MatchCategory.REACH)
    })

    it('ignores criteria the profile does not provide', () => {
      expect(thresholds.match({ ielts: 7 })).toBe(MatchCategory.SAFETY)
      expect(thresholds.match({ gpa: 3.2, gpaScale: 4 })).toBe(MatchCategory.SAFETY)
      expect(thresholds.match({})).toBe(MatchCategory.SAFETY)
    })

    it('is SAFETY when there are no thresholds at all', () => {
      const open = EligibilityThresholds.create({})
      expect(open.match({ gpa: 1, gpaScale: 4, ielts: 3 })).toBe(MatchCategory.SAFETY)
    })
  })

  describe('minGpaOnScale', () => {
    it('re-expresses the requirement on another scale', () => {
      expect(thresholds.minGpaOnScale(10)).toBe(7.5)
      expect(thresholds.minGpaOnScale(4)).toBe(3)
    })

    it('is null without a GPA requirement', () => {
      expect(EligibilityThresholds.create({ minIelts: 6 }).minGpaOnScale(10)).toBeNull()
    })
  })

  describe('create', () => {
    it('drops the scale when there is no GPA requirement', () => {
      expect(EligibilityThresholds.create({ gpaScale: 4 }).gpaScale).toBeNull()
    })

    it('rejects a GPA requirement without a valid scale', () => {
      expect(() => EligibilityThresholds.create({ minGpa: 3 })).toThrow('requires a gpaScale')
      expect(() => EligibilityThresholds.create({ minGpa: 3, gpaScale: 5 })).toThrow(
        'requires a gpaScale',
      )
    })

    it('rejects out-of-range values', () => {
      expect(() => EligibilityThresholds.create({ minGpa: 4.5, gpaScale: 4 })).toThrow(
        'outside the 4-point scale',
      )
      expect(() => EligibilityThresholds.create({ minIelts: 9.5 })).toThrow('0-9 band range')
      expect(() => EligibilityThresholds.create({ minToefl: 121 })).toThrow('0-120 range')
      expect(() => EligibilityThresholds.create({ minWorkExpYears: -1 })).toThrow(
        'cannot be negative',
      )
    })
  })
})
