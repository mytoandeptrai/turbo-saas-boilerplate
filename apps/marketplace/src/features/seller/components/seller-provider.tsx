'use client'

import { createContext, use } from 'react'

import type { Schemas } from '@/lib/api'

export interface SellerContextValue {
  business: Schemas['BusinessDto']
  businesses: Schemas['BusinessDto'][]
  select: (id: string) => void
}

export const SellerContext = createContext<SellerContextValue | null>(null)

export function useSeller(): SellerContextValue {
  const value = use(SellerContext)
  if (!value) throw new Error('useSeller must be used inside the seller layout')
  return value
}
