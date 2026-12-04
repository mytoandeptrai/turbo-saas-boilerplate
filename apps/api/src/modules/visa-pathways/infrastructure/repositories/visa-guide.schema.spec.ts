import { describe, expect, it } from 'vitest'

import { parseVisaGuide } from '@/modules/visa-pathways/infrastructure/repositories/visa-guide.schema'

const step = { title: 'Create an account', detail: 'Sign up on the portal' }

describe('parseVisaGuide', () => {
  it('fills the optional parts of a stored guide', () => {
    const guide = parseVisaGuide({ steps: [step], reviewedAt: '2026-12-04' })

    expect(guide).toEqual({
      fee: null,
      processingTime: null,
      steps: [{ ...step, duration: null, cost: null, tips: [], link: null }],
      documents: [],
      forms: [],
      sources: [],
      reviewedAt: '2026-12-04',
    })
  })

  it('returns null when the row has no guide', () => {
    expect(parseVisaGuide(undefined)).toBeNull()
  })

  it('rejects a guide without steps', () => {
    expect(parseVisaGuide({ steps: [], reviewedAt: '2026-12-04' })).toBeNull()
  })

  it('rejects links that are not web URLs', () => {
    const guide = parseVisaGuide({
      steps: [{ ...step, link: { label: 'Portal', url: 'javascript:alert(1)' } }],
      reviewedAt: '2026-12-04',
    })

    expect(guide).toBeNull()
  })
})
