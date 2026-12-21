import { buttonVariants } from '@workspace/ui/components/button'
import { PlugIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

/** Shown instead of business data while no Signet business is connected */
export function ConnectPrompt() {
  const t = useTranslations('seller.settings')
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed p-10 text-center">
      <PlugIcon className="size-6 text-muted-foreground" />
      <p className="max-w-md text-sm text-muted-foreground">{t('connectFirst')}</p>
      <Link href={appPaths.seller.settings.href} className={buttonVariants()}>
        {t('openSettings')}
      </Link>
    </div>
  )
}
