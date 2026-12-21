'use client'

import { useEffect, useState } from 'react'

import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE } from '@/i18n/config'

import type { Locale } from '@/i18n/config'
import '@/styles/globals.css'

// The root layout, and with it the next-intl provider, is gone when this renders
const TEXT: Record<
  Locale,
  { badge: string; title: string; fallback: string; errorId: string; retry: string }
> = {
  en: {
    badge: 'Critical error',
    title: 'Application failed to load',
    fallback: 'A critical error occurred. Please refresh the page.',
    errorId: 'Error ID',
    retry: 'Try again',
  },
  vi: {
    badge: 'Lỗi nghiêm trọng',
    title: 'Không tải được ứng dụng',
    fallback: 'Đã xảy ra lỗi nghiêm trọng. Vui lòng tải lại trang.',
    errorId: 'Mã lỗi',
    retry: 'Thử lại',
  },
}

function readLocale(): Locale {
  const stored = new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]*)`).exec(document.cookie)?.[1]
  if (isLocale(stored)) return stored
  return navigator.language.toLowerCase().startsWith('vi') ? 'vi' : DEFAULT_LOCALE
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  const text = TEXT[locale]

  useEffect(() => {
    console.error(error)
  }, [error])

  useEffect(() => {
    setLocale(readLocale())
  }, [])

  return (
    <html lang={locale}>
      <body>
        <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
          <div className="max-w-md space-y-8">
            <div className="relative select-none">
              <span className="text-[160px] leading-none font-black tracking-tighter text-muted-foreground/10">
                500
              </span>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="space-y-2">
                  <p className="text-sm font-semibold tracking-widest text-destructive uppercase">
                    {text.badge}
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight text-balance text-foreground">
                    {text.title}
                  </h1>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-pretty text-muted-foreground">
                {error.message || text.fallback}
              </p>
              {error.digest && (
                <p className="font-mono text-xs text-muted-foreground/60">
                  {text.errorId}: {error.digest}
                </p>
              )}
            </div>

            <button
              onClick={reset}
              className="rounded-md border border-border px-5 py-2 text-sm font-medium text-foreground hover:bg-accent"
            >
              {text.retry}
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
