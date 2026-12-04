'use client'

import { useSyncExternalStore } from 'react'

import { currentRedirectTo } from '@/lib/landing'

const subscribe = () => () => {}

/** `redirectTo` of the current URL; null on the server and until hydration. */
export function useRedirectTo(): string | null {
  return useSyncExternalStore(subscribe, currentRedirectTo, () => null)
}
