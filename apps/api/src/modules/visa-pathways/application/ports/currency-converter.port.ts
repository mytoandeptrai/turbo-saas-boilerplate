export interface CurrencyConverter {
  /** The amount in VND, or null when no rate is known for the currency. */
  toVnd(amount: number, currency: string): Promise<number | null>
}

export const CURRENCY_CONVERTER = Symbol('CURRENCY_CONVERTER')
