import { getTranslations } from 'next-intl/server'
import Link from 'next/link'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'

export async function SiteFooter() {
  const t = await getTranslations('footer')
  const links = [
    { href: '/llms.txt', label: 'llms.txt' },
    { href: `${API_URL}/openapi.yaml`, label: 'OpenAPI' },
    { href: '/playground', label: t('playground') },
    { href: '/merchants', label: t('merchants') },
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
