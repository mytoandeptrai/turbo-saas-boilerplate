import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

import type { Env } from '@/app/config/env.schema'
import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'

/** Static exchange rate table configured through EXCHANGE_RATES_VND. */
@Injectable()
export class EnvExchangeRateProvider implements ExchangeRateProvider {
  readonly #rates: ExchangeRates

  constructor(config: ConfigService<Env, true>) {
    this.#rates = ExchangeRates.create(config.get('EXCHANGE_RATES_VND', { infer: true }))
  }

  getRates(): ExchangeRates {
    return this.#rates
  }
}
