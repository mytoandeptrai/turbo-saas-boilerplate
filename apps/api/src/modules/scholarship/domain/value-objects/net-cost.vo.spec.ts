import { describe, expect, it } from 'vitest'

import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'
import { NetCost } from '@/modules/scholarship/domain/value-objects/net-cost.vo'

describe('netCost value object', () => {
  it('computes tuition after waiver plus living cost minus stipend', () => {
    const netCost = NetCost.create('USD', {
      annualTuition: 20_000,
      annualTuitionWaiver: 10_000,
      annualLivingCost: 12_000,
      annualStipend: 6000,
    })

    expect(netCost.annualNetCost).toBe(16_000)
    expect(netCost.annualTotalAid).toBe(16_000)
    expect(netCost.annualOutOfPocket).toBe(16_000)
    expect(netCost.annualSurplus).toBe(0)
  })

  it('reports a surplus instead of a negative out-of-pocket amount', () => {
    const netCost = NetCost.create('USD', {
      annualTuition: 5000,
      annualTuitionWaiver: 5000,
      annualLivingCost: 8000,
      annualStipend: 12_000,
    })

    expect(netCost.annualNetCost).toBe(-4000)
    expect(netCost.annualOutOfPocket).toBe(0)
    expect(netCost.annualSurplus).toBe(4000)
  })

  it('scales the total net cost by program duration', () => {
    const components = {
      annualTuition: 10_000,
      annualTuitionWaiver: 0,
      annualLivingCost: 2000,
      annualStipend: 0,
    }

    expect(NetCost.create('USD', components, 24).totalNetCost).toBe(24_000)
    expect(NetCost.create('USD', components, 18).totalNetCost).toBe(18_000)
    expect(NetCost.create('USD', components).totalNetCost).toBe(12_000)
  })

  it('converts every component to another currency', () => {
    const rates = ExchangeRates.create({ USD: 25_000 })
    const breakdown = NetCost.create(
      'USD',
      { annualTuition: 1000, annualTuitionWaiver: 400, annualLivingCost: 500, annualStipend: 100 },
      24,
    )
      .convertTo('VND', rates)
      .toBreakdown()

    expect(breakdown).toEqual({
      currency: 'VND',
      annualTuition: 25_000_000,
      annualTuitionWaiver: 10_000_000,
      annualLivingCost: 12_500_000,
      annualStipend: 2_500_000,
      annualTotalAid: 12_500_000,
      annualNetCost: 25_000_000,
      annualOutOfPocket: 25_000_000,
      annualSurplus: 0,
      totalNetCost: 50_000_000,
    })
  })

  it('rejects invalid input', () => {
    const valid = {
      annualTuition: 100,
      annualTuitionWaiver: 0,
      annualLivingCost: 100,
      annualStipend: 0,
    }

    expect(() => NetCost.create('usd', valid)).toThrow('Invalid currency code')
    expect(() => NetCost.create('USD', { ...valid, annualLivingCost: -1 })).toThrow(
      'Invalid annualLivingCost',
    )
    expect(() => NetCost.create('USD', { ...valid, annualStipend: Number.NaN })).toThrow(
      'Invalid annualStipend',
    )
    expect(() => NetCost.create('USD', { ...valid, annualTuitionWaiver: 101 })).toThrow(
      'Tuition waiver cannot exceed tuition',
    )
    expect(() => NetCost.create('USD', valid, 0)).toThrow('Invalid duration in months')
  })
})
