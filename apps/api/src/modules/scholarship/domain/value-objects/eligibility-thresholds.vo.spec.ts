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
      expect(thresholds.match({})).toBeNull()
    })

    it('is not categorized when no requirement is stated', () => {
      const open = EligibilityThresholds.create({})
      expect(open.match({ gpa: 1, gpaScale: 4, ielts: 3 })).toBeNull()
    })
  })

  describe('assess', () => {
    it('explains each judged criterion on the scale of the student', () => {
      const { category, reasons } = thresholds.assess({ gpa: 6, gpaScale: 10, ielts: 7 })

      expect(category).toBe('REACH')
      expect(reasons).toEqual([
        { criterion: 'GPA', status: 'MISSING', required: 7.5, actual: 6 },
        { criterion: 'IELTS', status: 'MET', required: 6.5, actual: 7 },
      ])
    })

    it('accepts either language test and reports the better result', () => {
      const both = EligibilityThresholds.create({ minIelts: 6.5, minToefl: 90 })

      expect(both.assess({ ielts: 5, toefl: 95 }).reasons).toEqual([
        { criterion: 'TOEFL', status: 'MET', required: 90, actual: 95 },
      ])
      expect(both.match({ toefl: 86 })).toBe('TARGET')
      expect(both.match({ toefl: 70 })).toBe('REACH')
    })

    it('treats a work experience minimum as a hard condition', () => {
      const experienced = EligibilityThresholds.create({ minWorkExpYears: 2 })

      expect(experienced.match({ workExpYears: 2 })).toBe('SAFETY')
      expect(experienced.assess({ workExpYears: 1.5 })).toEqual({
        category: 'REACH',
        reasons: [{ criterion: 'WORK_EXPERIENCE', status: 'MISSING', required: 2, actual: 1.5 }],
      })
    })

    it('does not let experience make up for a missed GPA requirement', () => {
      const strict = EligibilityThresholds.create({
        minGpa: 3,
        gpaScale: 4,
        minWorkExpYears: 2,
        valuesWorkExperience: true,
      })

      expect(strict.match({ gpa: 2.2, gpaScale: 4, workExpYears: 10 })).toBe('REACH')
    })

    it('counts solid experience in favour where no minimum is stated but it is valued', () => {
      const valued = EligibilityThresholds.create({ valuesWorkExperience: true })

      expect(valued.assess({ gpa: 2.2, gpaScale: 4, workExpYears: 5 })).toEqual({
        category: 'SAFETY',
        reasons: [{ criterion: 'WORK_EXPERIENCE', status: 'ADVANTAGE', required: null, actual: 5 }],
      })
      expect(valued.match({ workExpYears: 1 })).toBeNull()
      expect(EligibilityThresholds.create({}).match({ workExpYears: 5 })).toBeNull()
    })
  })

  describe('age limit', () => {
    const limited = EligibilityThresholds.create({ maxAge: 35 })

    it('accepts an applicant at the limit and rejects one above it', () => {
      expect(limited.assess({ age: 35 })).toEqual({
        category: 'SAFETY',
        reasons: [{ criterion: 'AGE', status: 'MET', required: 35, actual: 35 }],
      })
      expect(limited.assess({ age: 36 })).toEqual({
        category: 'REACH',
        reasons: [{ criterion: 'AGE', status: 'MISSING', required: 35, actual: 36 }],
      })
    })

    it('does not judge age without a limit or without the student age', () => {
      expect(limited.assess({ ielts: 7 }).reasons).toEqual([])
      expect(EligibilityThresholds.create({}).assess({ age: 40 }).category).toBeNull()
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
