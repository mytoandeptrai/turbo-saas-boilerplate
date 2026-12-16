import { describe, expect, it } from 'vitest'

import { visaExtractionTask } from '@/modules/visa-pathways/infrastructure/llm/visa-extraction.schema'

const minimal = { country: 'nz', visaSubclass: 'Post Study Work Visa', category: 'GRADUATE_WORK' }

describe('visa extraction schema', () => {
  it('normalizes codes and turns missing values into null', () => {
    expect(visaExtractionTask.parse({ ...minimal, financialProofCurrency: 'nzd' })).toEqual({
      country: 'NZ',
      visaSubclass: 'Post Study Work Visa',
      category: 'GRADUATE_WORK',
      minAge: null,
      maxAge: null,
      educationMin: null,
      englishRequirement: null,
      financialProofAmount: null,
      financialProofCurrency: 'NZD',
      financialProofAlternative: null,
      quotaPerYear: null,
      status: null,
      summaryMd: null,
      processingSteps: [],
    })
  })

  it('accepts a page that states no identity', () => {
    expect(visaExtractionTask.parse({})).toMatchObject({
      country: null,
      visaSubclass: null,
      category: null,
    })
  })

  it('rejects an unknown category or status', () => {
    expect(() => visaExtractionTask.parse({ ...minimal, category: 'TOURIST' })).toThrow()
    expect(() => visaExtractionTask.parse({ ...minimal, status: 'MAYBE' })).toThrow()
  })

  it('rejects impossible numbers', () => {
    expect(() => visaExtractionTask.parse({ ...minimal, minAge: 18.5 })).toThrow()
    expect(() => visaExtractionTask.parse({ ...minimal, quotaPerYear: 0 })).toThrow()
  })
})
