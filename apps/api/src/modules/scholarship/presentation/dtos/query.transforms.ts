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

export function QueryBoolean() {
  return Transform(({ value }: { value: unknown }) => {
    if (value === 'true' || value === true) return true
    if (value === 'false' || value === false) return false
    return value
  })
}
