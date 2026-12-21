import { useSyncExternalStore } from 'react'

export interface Session {
  accessToken: string
  refreshToken: string
  user: { id: string; email: string; role: 'ADMIN' | 'USER' }
}

const KEY = 'marketplace.session'
const listeners = new Set<() => void>()
let cached: { raw: string | null; value: Session | null } = { raw: null, value: null }

function read(): Session | null {
  const raw = globalThis.localStorage.getItem(KEY)
  if (raw !== cached.raw) {
    let value: Session | null = null
    try {
      value = raw ? (JSON.parse(raw) as Session) : null
    } catch {
      value = null
    }
    cached = { raw, value }
  }
  return cached.value
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  globalThis.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    globalThis.removeEventListener('storage', listener)
  }
}

export function getSession(): Session | null {
  return globalThis.localStorage === undefined ? null : read()
}

export function setSession(session: Session | null) {
  if (session) globalThis.localStorage.setItem(KEY, JSON.stringify(session))
  else globalThis.localStorage.removeItem(KEY)
  for (const listener of listeners) listener()
}

/** `undefined` while hydrating, `null` when signed out */
export function useSession(): Session | null | undefined {
  // oxlint-disable-next-line unicorn/no-useless-undefined -- undefined marks the server snapshot
  return useSyncExternalStore(subscribe, read, () => undefined)
}
