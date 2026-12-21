import type { ValueTransformer } from 'typeorm'

/** PostgreSQL `bigint` arrives as a string; expose it as a native bigint */
export const bigintTransformer: ValueTransformer = {
  to: (value: unknown) => (typeof value === 'bigint' ? value.toString() : value),
  from: (value: unknown) => (typeof value === 'string' ? BigInt(value) : value),
}
