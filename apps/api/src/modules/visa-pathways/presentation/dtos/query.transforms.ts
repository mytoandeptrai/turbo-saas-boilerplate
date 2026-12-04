import { Transform } from 'class-transformer'

/** Accepts `a,b` as well as repeated `?key=a&key=b` query parameters, upper-cased. */
export function UpperCsvArray() {
  return Transform(({ value }: { value: unknown }) => {
    if (value === undefined || value === null || value === '') return
    return (Array.isArray(value) ? value : [value])
      .flatMap((item) => String(item).split(','))
      .map((item) => item.trim().toUpperCase())
      .filter(Boolean)
  })
}
