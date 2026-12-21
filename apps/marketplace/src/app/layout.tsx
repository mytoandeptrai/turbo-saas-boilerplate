import { NextIntlClientProvider } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { Geist, Geist_Mono } from 'next/font/google'

import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { UserProvider } from '@/components/user-provider'
import { getServerUser } from '@/lib/server-user'

import { AppProvider } from './provide'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import '@/styles/globals.css'

const sans = Geist({ subsets: ['latin', 'vietnamese'], variable: '--font-sans' })
const mono = Geist_Mono({ subsets: ['latin', 'vietnamese'], variable: '--font-geist-mono' })

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta')
  return {
    title: { default: t('title'), template: `%s | ${t('title')}` },
    description: t('description'),
  }
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [locale, user] = await Promise.all([getLocale(), getServerUser()])
  return (
    <html lang={locale} className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col bg-background font-sans antialiased">
        <NextIntlClientProvider>
          <AppProvider>
            <UserProvider user={user}>
              <SiteHeader />
              <main
                id="main-content"
                className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6"
              >
                {children}
              </main>
              <SiteFooter />
            </UserProvider>
          </AppProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
