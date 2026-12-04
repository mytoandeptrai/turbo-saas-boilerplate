import type { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

export interface ExchangeRateProvider {
  getRates(): ExchangeRates
}

export const EXCHANGE_RATE_PROVIDER = Symbol('EXCHANGE_RATE_PROVIDER')
