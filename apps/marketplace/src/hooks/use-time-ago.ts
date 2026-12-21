import { useFormatter, useNow } from 'next-intl'

/** Relative time ("3 minutes ago") that keeps itself current */
export function useTimeAgo() {
  const format = useFormatter()
  const now = useNow({ updateInterval: 30_000 })
  return (date: string | null) => (date ? format.relativeTime(new Date(date), now) : '—')
}
