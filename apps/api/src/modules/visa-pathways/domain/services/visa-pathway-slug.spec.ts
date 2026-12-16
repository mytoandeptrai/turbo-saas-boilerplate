import { describe, expect, it } from 'vitest'

import { visaPathwaySlug } from '@/modules/visa-pathways/domain/services/visa-pathway-slug'

describe('visaPathwaySlug', () => {
  it('joins the country and the visa name', () => {
    expect(visaPathwaySlug('AU', '462 - Work and Holiday')).toBe('au-462-work-and-holiday')
  })

  it('drops accents and trailing punctuation', () => {
    expect(visaPathwaySlug('DE', 'Aufenthaltstitel für Fachkräfte (§18a)')).toBe(
      'de-aufenthaltstitel-fur-fachkrafte-18a',
    )
  })
})
