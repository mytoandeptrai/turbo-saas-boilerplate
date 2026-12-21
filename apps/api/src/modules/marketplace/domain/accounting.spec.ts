import { describe, expect, it } from 'vitest'

import { accountCreditCall, accountSale, summarize } from '@/modules/marketplace/domain/accounting'
import { parseUsdc } from '@/modules/marketplace/domain/money'

import type { SaleInput } from '@/modules/marketplace/domain/accounting'

const fees = { platformFeeBps: 200, signetFeeBps: 50, commissionBps: 1000 }

const sale = (overrides: Partial<SaleInput>): SaleInput => ({
  amount: parseUsdc('1'),
  isCompany: true,
  source: null,
  unitCost: 0n,
  providerShareBps: null,
  cacheHit: false,
  ...overrides,
})

describe('parseUsdc', () => {
  it('converts decimals to base units without floats', () => {
    expect(parseUsdc('0.05')).toBe(50_000n)
    expect(parseUsdc('1000')).toBe(1_000_000_000n)
    expect(parseUsdc('0.000001')).toBe(1n)
  })

  it('rejects malformed amounts', () => {
    expect(() => parseUsdc('1.0000001')).toThrow()
    expect(() => parseUsdc('-1')).toThrow()
    expect(() => parseUsdc('abc')).toThrow()
  })
})

describe('accountSale', () => {
  it('model A recognises 100% revenue and a production cost on cache miss', () => {
    const result = accountSale(sale({ source: 'A', unitCost: 10_000n }), fees)
    expect(result.revenue).toBe(1_000_000n)
    expect(result.signetFee).toBe(5000n)
    expect(result.costs).toEqual([{ kind: 'production', amount: 10_000n }])
  })

  it('model A does not pay production cost again on a cache hit', () => {
    const result = accountSale(sale({ source: 'A', unitCost: 10_000n, cacheHit: true }), fees)
    expect(result.costs).toEqual([])
  })

  it('model B allocates acquisition cost to every call', () => {
    const result = accountSale(sale({ source: 'B', unitCost: 100n, cacheHit: true }), fees)
    expect(result.revenue).toBe(1_000_000n)
    expect(result.costs).toEqual([{ kind: 'acquisition', amount: 100n }])
  })

  it('model C recognises only the commission and records the provider share', () => {
    const result = accountSale(sale({ source: 'C', providerShareBps: 9000 }), fees)
    expect(result.revenue).toBe(100_000n)
    expect(result.costs).toEqual([{ kind: 'provider_share', amount: 900_000n }])
  })

  it('model C falls back to the default commission', () => {
    const result = accountSale(sale({ source: 'C' }), fees)
    expect(result.revenue).toBe(100_000n)
  })

  it('other merchants only yield the platform fee', () => {
    const result = accountSale(sale({ isCompany: false, source: 'C' }), fees)
    expect(result.revenue).toBe(20_000n)
    expect(result.costs).toEqual([])
  })
})

describe('accountCreditCall', () => {
  const call = { isCompany: true, unitCost: 0n, providerShareBps: null, cacheHit: false }

  it('moves no revenue for self-produced data but still books the cost', () => {
    const result = accountCreditCall(
      { ...call, source: 'A', unitCost: 10_000n, listPrice: 50_000n },
      fees,
    )
    expect(result).toEqual({
      revenue: 0n,
      signetFee: 0n,
      costs: [{ kind: 'production', amount: 10_000n }],
    })
  })

  it('reclassifies the provider share out of top-up revenue for model C', () => {
    const result = accountCreditCall(
      { ...call, source: 'C', providerShareBps: 9000, listPrice: 100_000n },
      fees,
    )
    expect(result.revenue).toBe(-90_000n)
    expect(result.costs).toEqual([{ kind: 'provider_share', amount: 90_000n }])
  })

  it('is neutral for third-party merchants', () => {
    const result = accountCreditCall(
      { ...call, isCompany: false, source: 'A', listPrice: 1n },
      fees,
    )
    expect(result).toEqual({ revenue: 0n, signetFee: 0n, costs: [] })
  })
})

describe('summarize', () => {
  it('applies Net Gross Profit = Revenue - Signet Fees - Costs', () => {
    const rows = [
      sale({ source: 'A', unitCost: 10_000n }),
      sale({ source: 'C', providerShareBps: 9000 }),
      sale({ isCompany: false }),
    ].map((input) => Object.assign(input, accountSale(input, fees)))

    const summary = summarize(rows)

    expect(summary.gmv).toBe(3_000_000n)
    expect(summary.revenue).toBe(1_120_000n)
    expect(summary.cogs).toBe(10_000n)
    expect(summary.providerShare).toBe(900_000n)
    // Signet fees of the third-party merchant are not borne by the operator
    expect(summary.signetFees).toBe(10_000n)
    expect(summary.netProfit).toBe(1_100_000n)
    expect(summary.marginBps).toBe(9821)
  })

  it('returns a zero margin when there is no revenue', () => {
    expect(summarize([]).marginBps).toBe(0)
  })
})
