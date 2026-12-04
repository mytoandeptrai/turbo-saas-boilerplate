import { describe, expect, it } from 'vitest'

import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'
import { sortIdsByVnd } from '@/modules/scholarship/infrastructure/repositories/vnd-sort'

const rates = ExchangeRates.create({ USD: 25_000, TWD: 800 })

const rows = [
  { id: 'a-twd', amount: 100_000, currency: 'TWD' }, // 80m VND
  { id: 'b-usd', amount: 20_000, currency: 'USD' }, // 500m VND
  { id: 'c-vnd', amount: 90_000_000, currency: 'VND' },
  { id: 'd-none', amount: null, currency: 'USD' },
  { id: 'e-norate', amount: 5, currency: 'XXX' },
]

describe('sortIdsByVnd', () => {
  it('orders by converted value rather than the raw figure', () => {
    expect(sortIdsByVnd(rows, rates, 'asc')).toEqual([
      'a-twd',
      'c-vnd',
      'b-usd',
      'd-none',
      'e-norate',
    ])
  })

  it('keeps rows without a value last when descending', () => {
    expect(sortIdsByVnd(rows, rates, 'desc')).toEqual([
      'b-usd',
      'c-vnd',
      'a-twd',
      'd-none',
      'e-norate',
    ])
  })
})
