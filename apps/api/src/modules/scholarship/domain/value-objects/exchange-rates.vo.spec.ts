import { describe, expect, it } from 'vitest'

import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

describe('exchangeRates value object', () => {
  const rates = ExchangeRates.create({ USD: 25_000, EUR: 27_500, TWD: 800 })

  it('always includes VND as the base currency', () => {
    expect(rates.supports('VND')).toBe(true)
    expect(rates.currencies).toEqual(['EUR', 'TWD', 'USD', 'VND'])
  })

  it('converts a foreign currency to VND', () => {
    expect(rates.convert(100, 'USD', 'VND')).toBe(2_500_000)
  })

  it('converts VND to a foreign currency', () => {
    expect(rates.convert(2_750_000, 'VND', 'EUR')).toBe(100)
  })

  it('converts between two foreign currencies through VND', () => {
    expect(rates.convert(110, 'USD', 'EUR')).toBeCloseTo(100, 10)
  })

  it('returns the amount unchanged for the same currency', () => {
    expect(rates.convert(42, 'TWD', 'TWD')).toBe(42)
  })

  it('throws for an unsupported currency', () => {
    expect(() => rates.convert(1, 'JPY', 'VND')).toThrow('Unsupported currency: JPY')
  })

  it('rejects invalid rates and currency codes', () => {
    expect(() => ExchangeRates.create({ USD: 0 })).toThrow('Invalid exchange rate')
    expect(() => ExchangeRates.create({ USD: Number.NaN })).toThrow('Invalid exchange rate')
    expect(() => ExchangeRates.create({ usd: 1 })).toThrow('Invalid currency code')
    expect(() => ExchangeRates.create({ VND: 2 })).toThrow('VND rate must be 1')
  })
})
