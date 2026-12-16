import type { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

export interface NetCostComponents {
  /** Tuition before any waiver, per year */
  annualTuition: number
  /** Tuition waived by the scholarship, per year */
  annualTuitionWaiver: number
  annualLivingCost: number
  annualStipend: number
}

export interface NetCostBreakdown extends NetCostComponents {
  currency: string
  /** Tuition waiver + stipend */
  annualTotalAid: number
  /** May be negative when the stipend exceeds the remaining costs */
  annualNetCost: number
  /** Net cost floored at zero: what the student actually has to pay */
  annualOutOfPocket: number
  /** Stipend left over after all costs are paid */
  annualSurplus: number
  /** Net cost over the whole program duration; may be negative */
  totalNetCost: number
}

/**
 * Net cost value object
 *
 * Annual Net Cost = (Annual Tuition × (1 − TuitionCoveragePercent)) + Annual Living Cost − Annual Stipend
 *
 * All components are held in a single currency; `convertTo` produces the
 * same breakdown in another currency.
 */
export class NetCost {
  readonly #currency: string
  readonly #components: NetCostComponents
  readonly #durationMonths: number

  private constructor(currency: string, components: NetCostComponents, durationMonths: number) {
    this.#currency = currency
    this.#components = components
    this.#durationMonths = durationMonths
  }

  static create(currency: string, components: NetCostComponents, durationMonths = 12): NetCost {
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new Error(`Invalid currency code: ${currency}`)
    }
    for (const [name, value] of Object.entries(components)) {
      if (!Number.isFinite(value) || value < 0) {
        throw new Error(`Invalid ${name}: ${value}`)
      }
    }
    if (components.annualTuitionWaiver > components.annualTuition) {
      throw new Error('Tuition waiver cannot exceed tuition')
    }
    if (!Number.isInteger(durationMonths) || durationMonths <= 0) {
      throw new Error(`Invalid duration in months: ${durationMonths}`)
    }
    return new NetCost(currency, { ...components }, durationMonths)
  }

  get currency(): string {
    return this.#currency
  }

  get annualTotalAid(): number {
    return this.#components.annualTuitionWaiver + this.#components.annualStipend
  }

  get annualNetCost(): number {
    const { annualTuition, annualTuitionWaiver, annualLivingCost, annualStipend } = this.#components
    return annualTuition - annualTuitionWaiver + annualLivingCost - annualStipend
  }

  get annualOutOfPocket(): number {
    return Math.max(0, this.annualNetCost)
  }

  get annualSurplus(): number {
    return Math.max(0, -this.annualNetCost)
  }

  get totalNetCost(): number {
    return (this.annualNetCost * this.#durationMonths) / 12
  }

  convertTo(currency: string, rates: ExchangeRates): NetCost {
    const convert = (amount: number) => rates.convert(amount, this.#currency, currency)
    return new NetCost(
      currency,
      {
        annualTuition: convert(this.#components.annualTuition),
        annualTuitionWaiver: convert(this.#components.annualTuitionWaiver),
        annualLivingCost: convert(this.#components.annualLivingCost),
        annualStipend: convert(this.#components.annualStipend),
      },
      this.#durationMonths,
    )
  }

  toBreakdown(): NetCostBreakdown {
    return {
      currency: this.#currency,
      ...this.#components,
      annualTotalAid: this.annualTotalAid,
      annualNetCost: this.annualNetCost,
      annualOutOfPocket: this.annualOutOfPocket,
      annualSurplus: this.annualSurplus,
      totalNetCost: this.totalNetCost,
    }
  }
}
