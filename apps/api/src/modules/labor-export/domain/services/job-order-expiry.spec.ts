import { describe, expect, it } from 'vitest'

import {
  isJobOrderExpired,
  vietnamDate,
} from '@/modules/labor-export/domain/services/job-order-expiry'

const now = new Date('2026-12-16T03:00:00Z')
const order = (deadline: string | null, interviewDate: string | null, seenDaysAgo = 0) => ({
  deadline,
  interviewDate,
  lastCrawledAt: new Date(now.getTime() - seenDaysAgo * 86_400_000),
})

describe('isJobOrderExpired', () => {
  it('keeps an order open through its deadline day', () => {
    expect(isJobOrderExpired(order('2026-12-16', null), now)).toBe(false)
    expect(isJobOrderExpired(order('2026-12-15', null), now)).toBe(true)
  })

  it('prefers the deadline over the interview date', () => {
    expect(isJobOrderExpired(order('2026-12-20', '2026-12-10'), now)).toBe(false)
  })

  it('falls back to the interview date', () => {
    expect(isJobOrderExpired(order(null, '2026-12-10'), now)).toBe(true)
    expect(isJobOrderExpired(order(null, '2026-12-18'), now)).toBe(false)
  })

  it('expires an undated order once its source stops showing it', () => {
    expect(isJobOrderExpired(order(null, null, 59), now)).toBe(false)
    expect(isJobOrderExpired(order(null, null, 61), now)).toBe(true)
  })

  it('uses the Vietnamese calendar day', () => {
    expect(vietnamDate(new Date('2026-12-15T17:30:00Z'))).toBe('2026-12-16')
  })
})
