import { describe, expect, it } from 'vitest'

import { ApplicationStatus } from '@/modules/scholarship/domain/enums/application-status.enum'
import { applicationStatusAt } from '@/modules/scholarship/domain/services/application-window'

const date = (iso: string) => new Date(`${iso}T00:00:00.000Z`)

describe('applicationStatusAt', () => {
  const window = { applicationStart: date('2027-01-01'), deadline: date('2027-03-31') }

  it('is CLOSED before the window starts', () => {
    expect(applicationStatusAt(window, date('2026-12-31'))).toBe(ApplicationStatus.CLOSED)
  })

  it('is OPEN when the deadline is more than 30 days away', () => {
    expect(applicationStatusAt(window, date('2027-01-15'))).toBe(ApplicationStatus.OPEN)
  })

  it('is APPROACHING_DEADLINE within 30 days of the deadline', () => {
    expect(applicationStatusAt(window, date('2027-03-10'))).toBe(
      ApplicationStatus.APPROACHING_DEADLINE,
    )
  })

  it('is still APPROACHING_DEADLINE on the deadline day itself', () => {
    expect(applicationStatusAt(window, new Date('2027-03-31T18:00:00.000Z'))).toBe(
      ApplicationStatus.APPROACHING_DEADLINE,
    )
  })

  it('is CLOSED the day after the deadline', () => {
    expect(applicationStatusAt(window, date('2027-04-01'))).toBe(ApplicationStatus.CLOSED)
  })

  it('is OPEN without a deadline', () => {
    expect(
      applicationStatusAt({ applicationStart: null, deadline: null }, date('2027-01-01')),
    ).toBe(ApplicationStatus.OPEN)
  })

  it('ignores a missing start date', () => {
    expect(
      applicationStatusAt(
        { applicationStart: null, deadline: date('2027-03-31') },
        date('2026-06-01'),
      ),
    ).toBe(ApplicationStatus.OPEN)
  })
})
