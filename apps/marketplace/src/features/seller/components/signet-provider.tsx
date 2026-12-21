'use client'

import { createContext, use } from 'react'

import type { Schemas } from '@/lib/api'

export const SignetContext = createContext<Schemas['SignetConnectionDto'] | null>(null)

/** Merchant account and its connected Signet business (null while none is connected) */
export function useSignet(): Schemas['SignetConnectionDto'] {
  const value = use(SignetContext)
  if (!value) throw new Error('useSignet must be used inside the seller layout')
  return value
}
