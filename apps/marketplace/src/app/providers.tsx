'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@workspace/ui/components/sonner'
import { ThemeProvider } from 'next-themes'
import { useEffect, useRef } from 'react'

import { queryClient } from '@/lib/api'
import { useSession } from '@/lib/session'

import type { ReactNode } from 'react'

/** Drops cached private data when the signed-in account changes, including from another tab */
function useClearCacheOnAccountChange() {
  const userId = useSession()?.user.id
  const previous = useRef(userId)
  useEffect(() => {
    if (previous.current !== userId) {
      if (previous.current) queryClient.clear()
      previous.current = userId
    }
  }, [userId])
}

export function Providers({ children }: Readonly<{ children: ReactNode }>) {
  useClearCacheOnAccountChange()
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        {children}
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
