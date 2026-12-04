import { describe, expect, it } from 'vitest'

import { calculateNetCost } from '@/modules/scholarship/domain/services/net-cost-calculator'
import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

const rates = ExchangeRates.create({ USD: 25_000, TWD: 800, EUR: 27_500 })

const program = {
  annualTuition: 100_000,
  tuitionCurrency: 'TWD',
  estimatedAnnualLivingCost: 180_000,
  livingCostCurrency: 'TWD',
  durationMonths: 24,
  degreeLevel: 'MASTER' as const,
}

function scholarship(coverage: {
  coversTuition?: boolean
  tuitionCoveragePercent?: number
  monthlyStipendAmount?: number | null
  annualTuitionWaiverCap?: number | null
  monthlyStipendByDegree?: { BACHELOR?: number; MASTER?: number; PHD?: number }
}) {
  return {
    currency: 'TWD',
    coverage: {
      coversTuition: false,
      tuitionCoveragePercent: 0,
      annualTuitionWaiverCap: null,
      coversAccommodation: false,
      monthlyStipendAmount: null,
      monthlyStipendByDegree: {},
      coversHealthInsurance: false,
      coversAirfare: false,
      ...coverage,
    },
  }
}

describe('calculateNetCost', () => {
  it('is tuition plus living cost when self-funded', () => {
    const breakdown = calculateNetCost(program, null, rates).toBreakdown()

    expect(breakdown.currency).toBe('TWD')
    expect(breakdown.annualNetCost).toBe(280_000)
    expect(breakdown.annualTotalAid).toBe(0)
    expect(breakdown.totalNetCost).toBe(560_000)
  })

  it('applies the formula: tuition × (1 − coverage) + living − stipend', () => {
    const netCost = calculateNetCost(
      program,
      scholarship({ coversTuition: true, tuitionCoveragePercent: 50, monthlyStipendAmount: 5000 }),
      rates,
    )

    // 100,000 × 0.5 + 180,000 − 5,000 × 12
    expect(netCost.annualNetCost).toBe(170_000)
    expect(netCost.annualTotalAid).toBe(110_000)
  })

  it('yields a surplus for a full ride whose stipend exceeds living costs', () => {
    const netCost = calculateNetCost(
      program,
      scholarship({
        coversTuition: true,
        tuitionCoveragePercent: 100,
        monthlyStipendAmount: 20_000,
      }),
      rates,
    )

    expect(netCost.annualNetCost).toBe(-60_000)
    expect(netCost.annualOutOfPocket).toBe(0)
    expect(netCost.annualSurplus).toBe(60_000)
  })

  it('ignores the coverage percent when the scholarship does not cover tuition', () => {
    const netCost = calculateNetCost(
      program,
      scholarship({ coversTuition: false, tuitionCoveragePercent: 80, monthlyStipendAmount: 1000 }),
      rates,
    )

    expect(netCost.annualNetCost).toBe(268_000)
  })

  it('clamps the coverage percent to 0-100', () => {
    const over = calculateNetCost(
      program,
      scholarship({ coversTuition: true, tuitionCoveragePercent: 150 }),
      rates,
    )
    const under = calculateNetCost(
      program,
      scholarship({ coversTuition: true, tuitionCoveragePercent: -10 }),
      rates,
    )

    expect(over.annualNetCost).toBe(180_000)
    expect(under.annualNetCost).toBe(280_000)
  })

  it('converts living cost and stipend into the tuition currency', () => {
    const netCost = calculateNetCost(
      {
        ...program,
        annualTuition: 2000,
        tuitionCurrency: 'EUR',
        estimatedAnnualLivingCost: 11_000,
        livingCostCurrency: 'USD',
        durationMonths: 12,
      },
      { ...scholarship({ monthlyStipendAmount: 550 }), currency: 'USD' },
      rates,
    )

    // living 11,000 USD = 10,000 EUR; stipend 6,600 USD = 6,000 EUR
    expect(netCost.currency).toBe('EUR')
    expect(netCost.annualNetCost).toBeCloseTo(6000, 6)
  })

  it('expresses the result in VND through convertTo', () => {
    const netCost = calculateNetCost(program, null, rates).convertTo('VND', rates)

    expect(netCost.annualNetCost).toBe(224_000_000)
  })

  it('limits the tuition waiver to the annual cap', () => {
    const netCost = calculateNetCost(
      program,
      scholarship({
        coversTuition: true,
        tuitionCoveragePercent: 100,
        annualTuitionWaiverCap: 80_000,
      }),
      rates,
    )

    expect(netCost.toBreakdown().annualTuitionWaiver).toBe(80_000)
  })

  it('leaves a waiver below the cap untouched', () => {
    const netCost = calculateNetCost(
      program,
      scholarship({
        coversTuition: true,
        tuitionCoveragePercent: 50,
        annualTuitionWaiverCap: 500_000,
      }),
      rates,
    )

    expect(netCost.toBreakdown().annualTuitionWaiver).toBe(program.annualTuition / 2)
  })

  it('pays the stipend of the program degree level when one is stated', () => {
    const funding = scholarship({
      monthlyStipendAmount: 15_000,
      monthlyStipendByDegree: { MASTER: 20_000 },
    })

    const master = calculateNetCost({ ...program, degreeLevel: 'MASTER' }, funding, rates)
    const bachelor = calculateNetCost({ ...program, degreeLevel: 'BACHELOR' }, funding, rates)

    expect(master.toBreakdown().annualStipend).toBe(240_000)
    expect(bachelor.toBreakdown().annualStipend).toBe(180_000)
  })
})
