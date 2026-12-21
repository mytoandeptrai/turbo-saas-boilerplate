const UNIT = 1_000_000n

/** Base units (6 decimals) to a decimal string: "50000" -> "0.05" */
export function toDecimal(baseUnits: string | bigint, minFraction = 0): string {
  const value = BigInt(baseUnits)
  const negative = value < 0n
  const absolute = negative ? -value : value
  const whole = (absolute / UNIT).toLocaleString('en-US')
  let fraction = (absolute % UNIT).toString().padStart(6, '0').replace(/0+$/, '')
  fraction = fraction.padEnd(minFraction, '0')
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`
}

/** Human amount: at least two decimals, up to six for micro-prices */
export function formatUsdc(baseUnits: string | bigint): string {
  return `${toDecimal(baseUnits, 2)} USDC`
}

/** Plain decimal for form inputs (no thousands separators) */
export function toInputAmount(baseUnits: string): string {
  return toDecimal(baseUnits).replaceAll(',', '')
}

export function toNumber(baseUnits: string): number {
  return Number(BigInt(baseUnits)) / 1_000_000
}

export function formatBps(basisPoints: number): string {
  return `${(basisPoints / 100).toFixed(basisPoints % 100 === 0 ? 0 : 2)}%`
}

export function shorten(value: string, head = 6, tail = 4): string {
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`
}

export function formatTtl(seconds: number): string {
  if (seconds >= 86_400) return `${Math.round(seconds / 86_400)}d`
  if (seconds >= 3600) return `${Math.round(seconds / 3600)}h`
  if (seconds >= 60) return `${Math.round(seconds / 60)}m`
  return `${seconds}s`
}
