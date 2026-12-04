import { describe, expect, it } from 'vitest'

import {
  curatedScholarshipGuide,
  curatedEligibility,
} from '@/modules/scholarship/domain/guides/curated-scholarship-guides'
import { generalScholarshipGuide } from '@/modules/scholarship/domain/guides/general-scholarship-guide'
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
    expect(guide?.sources.some((source) => source.official)).toBe(true)
  })

  it.each([
    ['GB', 'Gates Cambridge Scholarships'],
    ['GB', 'Clarendon Scholarships'],
    ['GB', 'GREAT Scholarships'],
    ['GB', 'UCL Global Masters Scholarships'],
    ['SE', 'KTH Scholarship'],
    ['AT', 'Fully Funded PhD Program at Institute of Science and Technology Austria'],
  ])('has a hand-written guide for the university award %s %s', (countryCode, title) => {
    const guide = curatedScholarshipGuide(countryCode, title)

    expect(guide?.origin).toBe('CURATED')
    expect(guide?.sources[0]?.official).toBe(true)
  })

  it('matches a scholarship without a single host country in any country', () => {
    const title = 'Joint Japan World Bank Graduate Scholarship Program'

    expect(curatedScholarshipGuide('GB', title)?.origin).toBe('CURATED')
    expect(curatedScholarshipGuide('JP', title)?.origin).toBe('CURATED')
    expect(curatedEligibility('GB', title)?.minWorkExpYears).toBe(3)
  })

  it('carries the thresholds stated on the official eligibility page', () => {
    expect(curatedEligibility('AU', 'Australia Awards Scholarships')).toEqual({
      minWorkExpYears: 2,
      minGpa: 7,
      gpaScale: 10,
      minIelts: 6,
      minToefl: 73,
    })
    expect(curatedEligibility('US', 'Fulbright Foreign Student Program')).toMatchObject({
      minGpa: null,
      minIelts: 6.5,
      minToefl: 80,
    })
    expect(curatedEligibility('JP', 'ADB-Japan Scholarship Program')?.minWorkExpYears).toBe(2)
    expect(curatedEligibility('AU', 'Australia Awards Mekong-Australia Partnership')).toBeNull()
    expect(curatedEligibility('DE', 'DAAD Research Grants')).toBeNull()
  })

  it('labels applicant blogs as unofficial sources', () => {
    const sources = curatedScholarshipGuide('GB', 'Chevening Scholarship')?.sources ?? []

    expect(sources.filter((source) => !source.official).map((source) => source.url)).toContain(
      'https://phuonggiao.com/blog/hanh-trinh-chinh-phuc-hoc-bong-chevening-sieu-trai-nganh/',
    )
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

describe('generalScholarshipGuide', () => {
  it('gives university awards the usual route and links their own page', () => {
    const guide = generalScholarshipGuide('UNIVERSITY', 'https://www.deakin.edu.au/scholarships')

    expect(guide?.origin).toBe('GENERAL')
    expect(guide?.sources).toEqual([
      {
        label: 'Trang thông tin học bổng',
        url: 'https://www.deakin.edu.au/scholarships',
        official: true,
      },
    ])
  })

  it('marks a listing site as an unofficial source', () => {
    const guide = generalScholarshipGuide('UNIVERSITY', 'https://www.scholars4dev.com/lse-phd/')

    expect(guide?.sources[0]?.official).toBe(false)
  })

  it('has no generic route for government scholarships', () => {
    expect(generalScholarshipGuide('GOVERNMENT', 'https://example.org/award')).toBeNull()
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
