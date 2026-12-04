import { AgeRange } from '@/modules/visa-pathways/domain/value-objects/age-range.vo'

import type { VisaPathway } from '@/modules/visa-pathways/domain/models/visa-pathway'

export function visaPathway(overrides: Partial<VisaPathway> = {}): VisaPathway {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    slug: 'au-462-work-and-holiday',
    country: 'AU',
    visaSubclass: '462 - Work and Holiday',
    category: 'WORKING_HOLIDAY',
    ageRange: AgeRange.create(18, 30),
    educationMin: null,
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
