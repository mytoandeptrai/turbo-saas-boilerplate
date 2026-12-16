import { describe, expect, it } from 'vitest'

import { fundingTiersAtLeast } from '@/modules/scholarship/domain/enums/funding-type.enum'

describe('fundingTiersAtLeast', () => {
  it('returns only FULL_RIDE for the top tier', () => {
    expect(fundingTiersAtLeast('FULL_RIDE')).toEqual(['FULL_RIDE'])
  })

  it('returns the tier and everything more generous', () => {
    expect(fundingTiersAtLeast('PARTIAL_TUITION').toSorted()).toEqual([
      'FULL_RIDE',
      'FULL_TUITION',
      'PARTIAL_TUITION',
    ])
  })

  it('returns every tier for the lowest one', () => {
    expect(fundingTiersAtLeast('STIPEND_ONLY')).toHaveLength(4)
  })
})
