import type { LaborJobOrder } from '@/modules/labor-export/domain/models/labor-job-order'

/** An order without a date is kept this long after it was last seen on its source. */
export const UNDATED_ORDER_LIFETIME_DAYS = 60

const DAY_MS = 86_400_000

/** Today's calendar date in Vietnam, `YYYY-MM-DD`. */
export function vietnamDate(now: Date): string {
  return new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 10)
}

/**
 * An order is over once its deadline has passed, or its interview date when
 * no deadline is stated. Orders stating neither expire when their source
 * stops showing them for {@link UNDATED_ORDER_LIFETIME_DAYS} days.
 */
export function isJobOrderExpired(
  order: Pick<LaborJobOrder, 'deadline' | 'interviewDate' | 'lastCrawledAt'>,
  now: Date,
): boolean {
  const closesOn = order.deadline ?? order.interviewDate
  if (closesOn) return closesOn < vietnamDate(now)
  return now.getTime() - order.lastCrawledAt.getTime() > UNDATED_ORDER_LIFETIME_DAYS * DAY_MS
}
