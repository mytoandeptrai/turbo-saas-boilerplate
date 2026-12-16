import { describe, expect, it } from 'vitest'

import {
  jobOrderExtractionSchema,
  laborProgramExtractionSchema,
} from '@/modules/labor-export/infrastructure/llm/labor-extraction.schema'

describe('laborProgramExtractionSchema', () => {
  it('turns missing values into null and empty lists', () => {
    expect(
      laborProgramExtractionSchema.parse({ minAge: 18, salary: ' ~150.000 yên/tháng ' }),
    ).toEqual({
      industries: [],
      minAge: 18,
      maxAge: null,
      educationMin: null,
      languageRequirement: null,
      salary: '~150.000 yên/tháng',
      cost: null,
      contractDuration: null,
      operator: null,
      summaryMd: null,
      steps: [],
    })
  })

  it('rejects an implausible age', () => {
    expect(() => laborProgramExtractionSchema.parse({ minAge: 3 })).toThrow()
  })
})

describe('jobOrderExtractionSchema', () => {
  it('normalises the country code and keeps calendar dates', () => {
    const order = jobOrderExtractionSchema.parse({
      isJobOrder: true,
      title: 'Kiểm tra linh kiện tại Miyagi',
      country: 'jp',
      deadline: '2026-12-16',
    })
    expect(order).toMatchObject({ country: 'JP', deadline: '2026-12-16', interviewDate: null })
  })

  it('rejects a date in another format', () => {
    expect(() =>
      jobOrderExtractionSchema.parse({ isJobOrder: true, deadline: '16/12/2026' }),
    ).toThrow()
  })

  it('requires the page classification', () => {
    expect(() => jobOrderExtractionSchema.parse({ title: 'x' })).toThrow()
  })
})
