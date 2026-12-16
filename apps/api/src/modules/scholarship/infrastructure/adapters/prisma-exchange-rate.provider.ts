import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { PrismaService } from '@/app/database/prisma.service'
import { ExchangeRates } from '@/modules/scholarship/domain/value-objects/exchange-rates.vo'

import type { Env } from '@/app/config/env.schema'
import type { ExchangeRateProvider } from '@/modules/scholarship/application/ports/exchange-rate-provider.port'

/**
 * Exchange rates to VND from the `exchange_rates` table.
 *
 * Currencies missing from the table fall back to EXCHANGE_RATES_VND.
 */
@Injectable()
export class PrismaExchangeRateProvider implements ExchangeRateProvider {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async getRates(): Promise<ExchangeRates> {
    const rows = await this.prisma.exchangeRate.findMany({ where: { toCurrency: 'VND' } })
    return ExchangeRates.create({
      ...this.config.get('EXCHANGE_RATES_VND', { infer: true }),
      ...Object.fromEntries(rows.map((row) => [row.fromCurrency, row.rate.toNumber()])),
    })
  }
}
