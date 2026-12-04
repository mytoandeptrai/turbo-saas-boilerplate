import { describe, expect, it } from 'vitest'

import { LanguageLevel } from '@/modules/visa-pathways/domain/value-objects/language-level.vo'

describe('languageLevel value object', () => {
  it('reads IELTS and PTE minimums from the official wording', () => {
    const level = LanguageLevel.fromRequirement('IELTS 4.5+ or PTE 30+')
    expect(level.minIelts).toBe(4.5)
    expect(level.minPte).toBe(30)
  })

  it('reads a score that follows a short description', () => {
    const level = LanguageLevel.fromRequirement('English B2 (about IELTS 5.5) or German A1')
    expect(level.minIelts).toBe(5.5)
    expect(level.minPte).toBeNull()
  })

  it('is met when either test reaches its minimum', () => {
    const level = LanguageLevel.fromRequirement('IELTS 4.5+ or PTE 30+')
    expect(level.evaluate({ ielts: 4.5 })).toBe('MET')
    expect(level.evaluate({ pte: 36 })).toBe('MET')
    expect(level.evaluate({ ielts: 4, pte: 30 })).toBe('MET')
  })

  it('is not met when every supplied score is too low', () => {
    const level = LanguageLevel.fromRequirement('IELTS 5.0+ or PTE 36+')
    expect(level.evaluate({ ielts: 4.5 })).toBe('NOT_MET')
    expect(level.evaluate({ ielts: 4.5, pte: 30 })).toBe('NOT_MET')
  })

  it('is unknown without a comparable score', () => {
    expect(LanguageLevel.fromRequirement('IELTS 4.5+').evaluate({})).toBe('UNKNOWN')
    expect(LanguageLevel.fromRequirement('IELTS 4.5+').evaluate({ pte: 50 })).toBe('UNKNOWN')
  })

  it('is unknown when the requirement names no score', () => {
    const level = LanguageLevel.fromRequirement('Functional English')
    expect(level.isRequired).toBe(true)
    expect(level.evaluate({ ielts: 9 })).toBe('UNKNOWN')
  })

  it('is met when nothing is required', () => {
    expect(LanguageLevel.fromRequirement(null).evaluate({})).toBe('MET')
    expect(LanguageLevel.fromRequirement('  ').isRequired).toBe(false)
  })

  it('cannot rule out an applicant when another language also qualifies', () => {
    const level = LanguageLevel.fromRequirement('English B2 (about IELTS 5.5) or German A1')

    expect(level.evaluate({ ielts: 5 })).toBe('UNKNOWN')
    expect(level.evaluate({ ielts: 6 })).toBe('MET')
  })

  it('still rules out a low score when another language is required as well', () => {
    const level = LanguageLevel.fromRequirement('IELTS 6.0 and French B1')

    expect(level.evaluate({ ielts: 5 })).toBe('NOT_MET')
  })
})
