import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

import { appPaths } from '@/config/app-paths'
import { env } from '@/config/env'
import { features } from '@/config/features'

export async function SiteFooter() {
  const t = await getTranslations('footer')
  const links = [
    { href: appPaths.llms.href, label: 'llms.txt' },
    { href: `${env.NEXT_PUBLIC_API_URL}/openapi.yaml`, label: 'OpenAPI' },
    { href: appPaths.playground.href, label: t('playground') },
    ...(features.multiMerchant ? [{ href: appPaths.merchants.href, label: t('merchants') }] : []),
  ]
  return (
    <footer className="border-t">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-muted-foreground">
        <p>{t('note')}</p>
        <nav aria-label={t('label')} className="flex flex-wrap gap-4 font-mono">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hover:text-foreground"
              prefetch={false}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
