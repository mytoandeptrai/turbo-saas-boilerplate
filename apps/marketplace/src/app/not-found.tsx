import { Button } from '@workspace/ui/components/button'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

import { BackButton } from '@/components/back-button'
import { appPaths } from '@/config/app-paths'

export default async function NotFound() {
  const t = await getTranslations('errors')
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="max-w-md space-y-8">
        {/* Large decorative background number */}
        <div className="relative select-none">
          <span className="text-[160px] leading-none font-black tracking-tighter text-muted-foreground/10">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="space-y-2">
              <p className="text-sm font-semibold tracking-widest text-muted-foreground uppercase">
                {t('notFoundBadge')}
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-balance text-foreground">
                {t('notFoundTitle')}
              </h1>
            </div>
          </div>
        </div>

        <p className="text-sm text-pretty text-muted-foreground">{t('notFoundDescription')}</p>

        <div className="flex justify-center gap-3">
          <Button render={<Link href={appPaths.home.href} />} nativeButton={false}>
            {t('home')}
          </Button>
          <BackButton />
        </div>
      </div>
    </div>
  )
}
