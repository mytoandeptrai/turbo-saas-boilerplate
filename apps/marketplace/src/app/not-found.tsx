import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'

export default async function NotFound() {
  const t = await getTranslations('common')
  return (
    <div className="grid place-items-center gap-3 py-24 text-center">
      <h1 className="text-2xl font-semibold">{t('notFound')}</h1>
      <Link
        href={appPaths.home.href}
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        {t('backToCatalog')}
      </Link>
    </div>
  )
}
