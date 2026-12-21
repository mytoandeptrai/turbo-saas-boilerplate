/**
 * Value of a `jsonb` column. Typed `any` on purpose: a recursive JSON type makes
 * TypeORM's deep find/partial types exceed the instantiation limit, and
 * `unknown` is rejected by its insert/update types. Readers narrow the value.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export type JsonValue = any
