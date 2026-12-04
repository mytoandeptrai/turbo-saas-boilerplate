import { describe, expect, it } from 'vitest'

import { curatedScholarshipGuide } from '@/modules/scholarship/domain/guides/curated-scholarship-guides'
import { programApplicationGuide } from '@/modules/scholarship/domain/guides/program-guides'

describe('curatedScholarshipGuide', () => {
  it.each([
    ['GB', 'Chevening Scholarship'],
    ['GB', 'British Chevening Scholarships'],
    ['US', 'Fulbright Foreign Student Program'],
    ['AU', 'Australia Awards Scholarships'],
    ['NZ', 'Manaaki New Zealand Scholarships'],
    ['HU', 'Stipendium Hungaricum Scholarship'],
    ['SE', 'SI Scholarship for Global Professionals'],
    ['FR', 'France Excellence Eiffel Scholarship Program'],
    ['JP', 'Japanese Government (MEXT) Scholarship'],
    ['TW', 'Taiwan Scholarship Program'],
    ['EU', 'Erasmus Mundus Joint Masters'],
  ])('has a hand-written guide for %s %s', (countryCode, title) => {
    const guide = curatedScholarshipGuide(countryCode, title)

    expect(guide?.origin).toBe('CURATED')
    expect(guide?.steps.length).toBeGreaterThan(2)
    expect(guide?.sources.every((source) => source.official)).toBe(true)
  })

  it('tells the graduate and undergraduate GKS calendars apart', () => {
    const graduate = curatedScholarshipGuide('KR', 'Global Korea Scholarship (GKS) Graduate')
    const undergraduate = curatedScholarshipGuide(
      'KR',
      'Global Korea Scholarship (GKS) Undergraduate',
    )

    expect(graduate?.timeline).toContain('tháng 2')
    expect(undergraduate?.timeline).toContain('tháng 9')
  })

  it.each([
    ['AU', 'Australia Awards Maritime Security Scholarships'],
    ['HU', 'RESCO Erasmus Mundus Scholarship'],
    ['KR', 'GKS Exchange Students Program'],
    ['US', 'Chevening Scholarship'],
  ])('leaves %s %s to its extracted guide', (countryCode, title) => {
    expect(curatedScholarshipGuide(countryCode, title)).toBeNull()
  })
})

describe('programApplicationGuide', () => {
  it('sends UK bachelor applicants to UCAS and master applicants to the university', () => {
    expect(programApplicationGuide('GB', 'BACHELOR')?.applyAt?.label).toBe('UCAS')
    expect(programApplicationGuide('GB', 'MASTER')?.applyAt).toBeNull()
  })

  it('routes German programs through APS and uni-assist', () => {
    const guide = programApplicationGuide('DE', 'MASTER')

    expect(guide?.origin).toBe('GENERAL')
    expect(guide?.applyAt?.label).toBe('uni-assist')
    expect(guide?.steps.map((step) => step.title)).toContain('Xin chứng chỉ APS')
  })

  it('always opens with the program requirements and ends with the visa', () => {
    const steps = programApplicationGuide('US', 'PHD')?.steps ?? []

    expect(steps[0]?.title).toBe('Kiểm tra yêu cầu đầu vào của chương trình')
    expect(steps.at(-1)?.title).toBe('Xin visa du học')
  })

  it('has no guide for a country without a known route', () => {
    expect(programApplicationGuide('ZZ', 'MASTER')).toBeNull()
  })
})
