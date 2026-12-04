/**
 * Exchange rates value object
 *
 * Holds how many VND one unit of each currency is worth and converts
 * between any two known currencies through VND.
 */
export class ExchangeRates {
  static readonly BASE_CURRENCY = 'VND'

  readonly #vndPerUnit: ReadonlyMap<string, number>

  private constructor(vndPerUnit: ReadonlyMap<string, number>) {
    this.#vndPerUnit = vndPerUnit
  }

  static create(vndPerUnit: Record<string, number>): ExchangeRates {
    const rates = new Map<string, number>([[ExchangeRates.BASE_CURRENCY, 1]])
    for (const [currency, rate] of Object.entries(vndPerUnit)) {
      if (!/^[A-Z]{3}$/.test(currency)) {
        throw new Error(`Invalid currency code: ${currency}`)
      }
      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error(`Invalid exchange rate for ${currency}: ${rate}`)
      }
      rates.set(currency, rate)
    }
    if (rates.get(ExchangeRates.BASE_CURRENCY) !== 1) {
      throw new Error('VND rate must be 1')
    }
    return new ExchangeRates(rates)
  }

  get currencies(): string[] {
    return [...this.#vndPerUnit.keys()].toSorted()
  }

  supports(currency: string): boolean {
    return this.#vndPerUnit.has(currency)
  }

  convert(amount: number, from: string, to: string): number {
    if (from === to) return amount
    return (amount * this.#rate(from)) / this.#rate(to)
  }

  #rate(currency: string): number {
    const rate = this.#vndPerUnit.get(currency)
    if (rate === undefined) {
      throw new Error(`Unsupported currency: ${currency}`)
    }
    return rate
  }
}
