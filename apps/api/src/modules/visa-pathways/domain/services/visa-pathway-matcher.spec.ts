import { describe, expect, it } from 'vitest'

import {
  assessPathway,
  hasProfile,
} from '@/modules/visa-pathways/domain/services/visa-pathway-matcher'
import { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'

import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'

function pathway(overrides: Partial<VisaPathway> = {}): VisaPathway {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'au-462-work-and-holiday',
    country: 'AU',
    visaSubclass: '462 - Work and Holiday',
    category: 'WORKING_HOLIDAY',
    ageRange: AgeRange.create(18, 30),
    educationMin: 'Tertiary / At least 2 years of undergraduate university study',
    englishRequirement: 'IELTS 4.5+ or PTE 30+',
    financialProofMinVnd: 87_500_000,
    financialProof: { amount: 5000, currency: 'AUD' },
    financialProofAlternative: null,
    quotaPerYear: 1500,
    status: 'BALLOT_SYSTEM',
    officialUrl: 'https://immi.homeaffairs.gov.au/',
    summaryMd: '',
    processingSteps: [],
    guide: null,
    updatedAt: new Date('2026-12-01'),
    ...overrides,
  }
}

const strongProfile = {
  age: 24,
  educationLevel: 'BACHELOR',
  ielts: 6.5,
  availableFundsVnd: 120_000_000,
} as const

describe('assessPathway', () => {
  it('flags a ballot even when every criterion is met', () => {
    const assessment = assessPathway(pathway(), strongProfile)

    expect(assessment.verdict).toBe('ELIGIBLE_BALLOT')
    expect(assessment.criteria).toEqual({
      age: 'MET',
      education: 'MET',
      english: 'MET',
      funds: 'MET',
    })
    expect(assessment.notes[0]).toContain('1500 suất mỗi năm, bốc thăm ngẫu nhiên')
    expect(assessment.yearsLeft).toBe(6)
  })

  it('is ELIGIBLE for an open pathway', () => {
    const assessment = assessPathway(pathway({ status: 'OPEN', quotaPerYear: null }), strongProfile)
    expect(assessment.verdict).toBe('ELIGIBLE')
    expect(assessment.notes).toEqual([])
  })

  it.each(['CLOSED', 'UPCOMING'] as const)('is ELIGIBLE_NOT_OPEN when %s', (status) => {
    expect(assessPathway(pathway({ status }), strongProfile).verdict).toBe('ELIGIBLE_NOT_OPEN')
  })

  it('mentions the filled quota of a closed pathway', () => {
    const assessment = assessPathway(
      pathway({ status: 'CLOSED', quotaPerYear: 100 }),
      strongProfile,
    )
    expect(assessment.notes[0]).toContain('Hạn ngạch 100 suất mỗi năm đã hết')
  })

  it('is NOT_ELIGIBLE above the age limit', () => {
    const assessment = assessPathway(pathway(), { ...strongProfile, age: 31 })
    expect(assessment.verdict).toBe('NOT_ELIGIBLE')
    expect(assessment.criteria.age).toBe('NOT_MET')
  })

  it('reports the funds shortfall', () => {
    const assessment = assessPathway(pathway(), { ...strongProfile, availableFundsVnd: 50_000_000 })
    expect(assessment.verdict).toBe('NOT_ELIGIBLE')
    expect(assessment.fundsShortfallVnd).toBe(37_500_000)
  })

  it('needs no funds check when no proof of funds is required', () => {
    const assessment = assessPathway(pathway({ financialProofMinVnd: 0 }), {
      ...strongProfile,
      availableFundsVnd: undefined,
    })
    expect(assessment.criteria.funds).toBe('MET')
  })

  it('is NEEDS_REVIEW when a criterion cannot be judged', () => {
    const assessment = assessPathway(pathway(), { age: 24, availableFundsVnd: 120_000_000 })
    expect(assessment.verdict).toBe('NEEDS_REVIEW')
    expect(assessment.criteria.education).toBe('UNKNOWN')
    expect(assessment.criteria.english).toBe('UNKNOWN')
    expect(assessment.notes).toContain('Hãy đối chiếu yêu cầu tiếng Anh với trang chính thức.')
  })

  it('lets a failed criterion outweigh an unknown one', () => {
    expect(assessPathway(pathway(), { age: 40 }).verdict).toBe('NOT_ELIGIBLE')
  })
  it('names every criterion the applicant fails', () => {
    const { notes } = assessPathway(pathway(), { ...strongProfile, age: 35, ielts: 4 })

    expect(notes).toContain(
      'Tuổi của bạn nằm ngoài giới hạn: phải từ 18 tuổi và không quá 30 tuổi.',
    )
    expect(notes).toContain('Điểm tiếng Anh của bạn thấp hơn yêu cầu: IELTS 4.5+ or PTE 30+.')
  })

  it('keeps a pathway open for review when something else replaces own funds', () => {
    const assessment = assessPathway(
      pathway({ financialProofAlternative: 'a declaration of commitment from a sponsor' }),
      { ...strongProfile, availableFundsVnd: 10_000_000 },
    )

    expect(assessment.criteria.funds).toBe('UNKNOWN')
    expect(assessment.verdict).toBe('NEEDS_REVIEW')
    expect(assessment.fundsShortfallVnd).toBe(77_500_000)
    expect(assessment.notes).toContain(
      'Tiền của bạn chưa đủ, nhưng có thể thay bằng: a declaration of commitment from a sponsor. Hãy kiểm tra trên trang chính thức.',
    )
  })

  it('asks for a review when evidence is required without a stated amount', () => {
    const assessment = assessPathway(
      pathway({ financialProofMinVnd: 0, financialProofAlternative: 'a sponsor letter' }),
      { ...strongProfile, availableFundsVnd: 10_000_000 },
    )

    expect(assessment.criteria.funds).toBe('UNKNOWN')
    expect(assessment.notes).toContain(
      'Không nêu mức tiền cố định, nhưng cần chứng minh tài chính bằng: a sponsor letter. Hãy kiểm tra trên trang chính thức.',
    )
  })
})

describe('hasProfile', () => {
  it('is false for an empty profile', () => {
    expect(hasProfile({})).toBe(false)
    expect(hasProfile({ age: undefined })).toBe(false)
    expect(hasProfile({ age: 20 })).toBe(true)
  })
})
