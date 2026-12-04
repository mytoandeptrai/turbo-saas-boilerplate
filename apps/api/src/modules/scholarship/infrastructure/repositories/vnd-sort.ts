import type { PrismaService } from '@/app/database/prisma.service'

export interface MoneyRow {
  id: string
  amount: number | null
  currency: string
}

/**
 * Orders ids by their amount converted to VND, so figures in different
 * currencies compare by value. Rows without an amount or without a known
 * exchange rate go last in either direction; ties keep id order.
 */
export function sortIdsByVnd(
  rows: MoneyRow[],
  ratesToVnd: ReadonlyMap<string, number>,
  sortOrder: 'asc' | 'desc',
): string[] {
  const direction = sortOrder === 'asc' ? 1 : -1
  const valued = rows.map(({ id, amount, currency }) => {
    const rate = currency === 'VND' ? 1 : ratesToVnd.get(currency)
    return { id, vnd: amount === null || rate === undefined ? null : amount * rate }
  })
  return valued
    .toSorted((a, b) => {
      if (a.vnd === null || b.vnd === null) {
        if (a.vnd !== b.vnd) return a.vnd === null ? 1 : -1
      } else if (a.vnd !== b.vnd) {
        return (a.vnd - b.vnd) * direction
      }
      return a.id < b.id ? -1 : 1
    })
    .map(({ id }) => id)
}

export async function loadRatesToVnd(prisma: PrismaService): Promise<Map<string, number>> {
  const rates = await prisma.exchangeRate.findMany({ where: { toCurrency: 'VND' } })
  return new Map(rates.map(({ fromCurrency, rate }) => [fromCurrency, rate.toNumber()]))
}

/** Restores the order of `ids` on rows fetched with an `in` filter. */
export function inIdOrder<T extends { id: string }>(ids: string[], rows: T[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}
