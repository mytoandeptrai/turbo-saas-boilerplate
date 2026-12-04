import { Analytics } from '@vercel/analytics/next'

import { env } from '@/config/env'
import { JsonLd, siteJsonLd } from '@/lib/seo/json-ld'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo/site'

import { AppProvider } from './provide'

import type { Metadata } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: học bổng, chi phí thực và lộ trình visa`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SITE_NAME,
  },
  twitter: {
    card: 'summary_large_image',
  },
  ...(env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION && {
    verification: { google: env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
  }),
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#FAF9F6" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#09090b" />
      </head>
      <body className="grid min-h-dvh antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:ring-2 focus:ring-ring"
        >
          Bỏ qua, đến nội dung chính
        </a>
        <JsonLd data={siteJsonLd()} />
        <AppProvider>{children}</AppProvider>
        <Analytics />
      </body>
    </html>
  )
}
