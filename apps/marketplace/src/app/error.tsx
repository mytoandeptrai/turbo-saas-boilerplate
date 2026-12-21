'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useEffect } from 'react'

import { appPaths } from '@/config/app-paths'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('errors')

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="max-w-md space-y-8">
        {/* Large decorative background number */}
        <div className="relative select-none">
          <span className="text-[160px] leading-none font-black tracking-tighter text-muted-foreground/10">
            500
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="space-y-2">
              <p className="text-sm font-semibold tracking-widest text-destructive uppercase">
                {t('badge')}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-balance text-foreground">
                {t('title')}
              </h1>
            </div>
          </div>
        </div>

        {/* Error details */}
        <div className="space-y-2">
          <p className="text-sm text-pretty text-muted-foreground">
            {error.message || t('fallback')}
          </p>
          {error.digest && (
            <p className="font-mono text-xs text-muted-foreground/60">
              {t('errorId', { id: error.digest })}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-3">
          <Button onClick={reset}>{t('retry')}</Button>
          <Button
            render={<Link href={appPaths.home.href} />}
            nativeButton={false}
            variant="outline"
          >
            {t('home')}
          </Button>
        </div>
      </div>
    </div>
  )
}
