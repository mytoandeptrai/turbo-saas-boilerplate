import { Injectable } from '@nestjs/common'

import { PrismaService } from '@/app/database/prisma.service'

import type { CurrencyConverter } from '@/modules/visa-pathways/application/ports/currency-converter.port'

/** Converts through the `exchange_rates` table. */
@Injectable()
export class PrismaCurrencyConverter implements CurrencyConverter {
  constructor(private readonly prisma: PrismaService) {}

  async toVnd(amount: number, currency: string): Promise<number | null> {
    if (currency === 'VND') return amount
    const row = await this.prisma.exchangeRate.findUnique({
      where: { fromCurrency_toCurrency: { fromCurrency: currency, toCurrency: 'VND' } },
    })
    return row ? Math.round(amount * row.rate.toNumber()) : null
  }
}
