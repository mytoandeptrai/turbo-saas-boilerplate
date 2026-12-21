import { useSyncExternalStore } from 'react'

export interface CartLine {
  slug: string
  name: string
  price: string
  imageUrl: string | null
  businessName: string
  quantity: number
}

const KEY = 'marketplace.cart'
const EMPTY: CartLine[] = []
const listeners = new Set<() => void>()
let cached: { raw: string | null; value: CartLine[] } = { raw: null, value: EMPTY }

function read(): CartLine[] {
  const raw = globalThis.localStorage.getItem(KEY)
  if (raw !== cached.raw) {
    let value = EMPTY
    try {
      value = raw ? (JSON.parse(raw) as CartLine[]) : EMPTY
    } catch {
      value = EMPTY
    }
    cached = { raw, value }
  }
  return cached.value
}

function write(lines: CartLine[]) {
  globalThis.localStorage.setItem(KEY, JSON.stringify(lines))
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  globalThis.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener('storage', listener)
  }
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY)
}

export function addToCart(line: Omit<CartLine, 'quantity'>, quantity = 1) {
  const lines = read()
  const existing = lines.find((item) => item.slug === line.slug)
  write(
    existing
      ? lines.map((item) =>
          item.slug === line.slug ? { ...item, quantity: item.quantity + quantity } : item,
        )
      : [...lines, { ...line, quantity }],
  )
}

export function setQuantity(slug: string, quantity: number) {
  write(
    read().flatMap((item) => {
      if (item.slug !== slug) return [item]
      return quantity > 0 ? [{ ...item, quantity }] : []
    }),
  )
}

export function clearCart() {
  write(EMPTY)
}

export function cartTotal(lines: CartLine[]): bigint {
  return lines.reduce((sum, line) => sum + BigInt(line.price) * BigInt(line.quantity), 0n)
}
