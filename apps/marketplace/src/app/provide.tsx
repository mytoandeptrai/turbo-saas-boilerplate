'use client'

import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from '@workspace/ui/components/sonner'
import { useLocale } from 'next-intl'
import { ThemeProvider } from 'next-themes'
import * as z from 'zod'

import { queryClient } from '@/lib/react-query'

export const AppProvider = ({ children }: Readonly<{ children: React.ReactNode }>) => {
  // Form validation messages follow the UI language
  z.config(useLocale() === 'vi' ? z.locales.vi() : z.locales.en())

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
        {children}
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  )
}
