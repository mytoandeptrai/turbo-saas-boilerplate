import { describe, expect, it } from 'vitest'

import { getTotalPages } from './table-pagination'

describe('getTotalPages', () => {
  it('rounds a partial last page up', () => {
    expect(getTotalPages({ total: 41, pageSize: 20 })).toBe(3)
  })

  it('is zero while the list is loading or empty', () => {
    expect(getTotalPages(undefined)).toBe(0)
    expect(getTotalPages({ total: 0, pageSize: 20 })).toBe(0)
  })
})
