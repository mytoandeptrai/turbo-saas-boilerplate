import { Transform } from 'class-transformer'

/** Accepts `a,b` as well as repeated `?key=a&key=b` query parameters. */
export function CsvArray(options: { upperCase?: boolean } = {}) {
  return Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') return
    const items = (Array.isArray(value) ? value : [value])
      .flatMap((item) => String(item).split(','))
      .map((item) => item.trim())
      .filter(Boolean)
    return options.upperCase ? items.map((item) => item.toUpperCase()) : items
  })
}

/**
 * Reads the raw query value: implicit conversion has already turned any
 * non-empty string, including "false", into `true` by the time `value` is set.
 */
export function QueryBoolean() {
  return Transform(({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
    const raw = obj[key]
    if (raw === 'true' || raw === true) return true
    if (raw === 'false' || raw === false) return false
    return raw
  })
}
