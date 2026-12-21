import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'

import { SiteHeader } from '@/components/site-header'

import { Providers } from './providers'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/styles/globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return {
    title: { default: t('title'), template: `%s | ${t('title')}` },
    description: t('description'),
  }
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale()
  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-dvh bg-background antialiased">
        <NextIntlClientProvider>
          <Providers>
            <SiteHeader />
            <main id="main-content" className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
              {children}
            </main>
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
