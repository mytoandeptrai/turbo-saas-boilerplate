import { describe, expect, it } from 'vitest'

import { slugify } from '@/modules/scholarship/domain/services/slugify'

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('Global Korea Scholarship (GKS) 2027')).toBe('global-korea-scholarship-gks-2027')
  })

  it('strips Vietnamese diacritics', () => {
    expect(slugify('Học bổng Đài Loan – MOE')).toBe('hoc-bong-dai-loan-moe')
  })

  it('trims leading and trailing separators', () => {
    expect(slugify('  --DAAD EPOS--  ')).toBe('daad-epos')
  })
})
