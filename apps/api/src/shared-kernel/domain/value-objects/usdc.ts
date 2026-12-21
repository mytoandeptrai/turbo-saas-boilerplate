/** USDC has 6 decimals; all amounts are integers in base units. */
export const USDC_DECIMALS = 6
const UNIT = 10n ** BigInt(USDC_DECIMALS)
const DECIMAL_PATTERN = /^\d+(\.\d{1,6})?$/

/** Parse a decimal string such as "0.05" into base units (50000n). */
export function parseUsdc(value: string): bigint {
  const trimmed = value.trim()
  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new Error(`Invalid USDC amount: "${value}"`)
  }
  const [whole = '0', fraction = ''] = trimmed.split('.')
  return BigInt(whole) * UNIT + BigInt(fraction.padEnd(USDC_DECIMALS, '0'))
}

export function isUsdcAmount(value: string): boolean {
  return DECIMAL_PATTERN.test(value.trim())
}

/** Share of an amount expressed in basis points, rounded down. */
export function bps(amount: bigint, basisPoints: number): bigint {
  return (amount * BigInt(basisPoints)) / 10_000n
}

/** Format base units as a decimal string without trailing zeros: 50000n → "0.05". */
export function formatUsdc(amount: bigint): string {
  const fraction = (amount % UNIT).toString().padStart(USDC_DECIMALS, '0').replace(/0+$/, '')
  return fraction ? `${amount / UNIT}.${fraction}` : (amount / UNIT).toString()
}
