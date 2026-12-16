import { describe, expect, it } from 'vitest'

import { formatDuration, formatPages, pollInterval } from '@/features/crawlers/format'

describe('formatPages', () => {
  it('shows progress against the total once it is known', () => {
    expect(formatPages({ pagesTotal: 9, pagesProcessed: 3 })).toBe('3/9 trang')
  })

  it('shows only the processed count before the feeds are listed', () => {
    expect(formatPages({ pagesTotal: null, pagesProcessed: 0 })).toBe('0 trang')
  })

  it('treats a missing processed count as zero', () => {
    expect(formatPages({ pagesTotal: 4, pagesProcessed: null })).toBe('0/4 trang')
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '0 ms'],
    [999, '999 ms'],
    [1000, '1 giây'],
    [59_400, '59 giây'],
    [60_000, '1 phút 0 giây'],
    [125_000, '2 phút 5 giây'],
  ])('formats %i ms as %s', (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected)
  })
})

describe('pollInterval', () => {
  it('polls every 3 seconds while a run is in progress', () => {
    expect(pollInterval(1)).toBe(3000)
  })

  it('polls slowly when idle or before the first response', () => {
    expect(pollInterval(0)).toBe(15_000)
    expect(pollInterval(undefined)).toBe(15_000)
  })
})
