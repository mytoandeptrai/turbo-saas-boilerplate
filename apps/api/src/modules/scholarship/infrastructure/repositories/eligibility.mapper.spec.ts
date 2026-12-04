import { describe, expect, it } from 'vitest'

import { eligibilityWhere } from '@/modules/scholarship/infrastructure/repositories/eligibility.mapper'

describe('eligibilityWhere', () => {
  it('converts a GPA across scales without float noise', () => {
    // 6.6 / 10 * 4 is 2.6399999999999997 in floating point
    const [condition] = eligibilityWhere({ maxRequiredGpa: { gpa: 6.6, scale: 10 } })
    expect(condition?.OR).toContainEqual({ gpaScale: 4, minGpa: { lte: 2.64 } })
    expect(condition?.OR).toContainEqual({ gpaScale: 10, minGpa: { lte: 6.6 } })
  })
})
