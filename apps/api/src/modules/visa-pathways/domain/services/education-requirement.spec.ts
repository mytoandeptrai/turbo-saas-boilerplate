import { describe, expect, it } from 'vitest'

import {
  evaluateEducation,
  minimumEducationLevel,
} from '@/modules/visa-pathways/domain/services/education-requirement'

describe('education requirement', () => {
  it.each([
    ['Tertiary / At least 2 years of undergraduate university study', 'VOCATIONAL'],
    ['Degree or at least 2 years of vocational training', 'VOCATIONAL'],
    ["Bachelor's degree with at least 3 years of full-time study", 'BACHELOR'],
    ["Master's degree or higher", 'MASTER'],
    ['Completed secondary education', 'HIGH_SCHOOL'],
  ])('reads "%s" as %s', (text, level) => {
    expect(minimumEducationLevel(text)).toBe(level)
  })

  it('does not guess a level from unrelated wording', () => {
    expect(minimumEducationLevel('An eligible New Zealand qualification')).toBeNull()
    expect(minimumEducationLevel(null)).toBeNull()
  })

  it('compares the applicant level with the minimum', () => {
    const requirement = "Bachelor's degree"
    expect(evaluateEducation(requirement, 'MASTER')).toBe('MET')
    expect(evaluateEducation(requirement, 'BACHELOR')).toBe('MET')
    expect(evaluateEducation(requirement, 'VOCATIONAL')).toBe('NOT_MET')
  })

  it('is unknown when the wording or the applicant level is not known', () => {
    expect(evaluateEducation('An eligible New Zealand qualification', 'PHD')).toBe('UNKNOWN')
    expect(evaluateEducation("Bachelor's degree", undefined)).toBe('UNKNOWN')
  })

  it('is met when nothing is required', () => {
    expect(evaluateEducation(null, undefined)).toBe('MET')
  })
})
