import { describe, expect, it } from 'vitest'

import { describeFields } from './describe-fields'

describe('describeFields', () => {
  it('flattens nested objects and arrays into typed paths', () => {
    const fields = describeFields({
      token: 'USDC',
      holders: [{ rank: 1, address: '0xabc' }],
      meta: { fresh: true },
      tags: [],
    })
    expect(fields).toEqual([
      { path: 'token', type: 'string', example: 'USDC' },
      { path: 'holders[].rank', type: 'number', example: '1' },
      { path: 'holders[].address', type: 'string', example: '0xabc' },
      { path: 'meta.fresh', type: 'boolean', example: 'true' },
      { path: 'tags', type: 'array', example: '[]' },
    ])
  })

  it('returns nothing for a missing sample', () => {
    expect(describeFields(null)).toEqual([])
  })
})
