'use client'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { LogOutIcon, MoonIcon, ShoppingCartIcon, StoreIcon, SunIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { LOCALE_COOKIE } from '@/i18n/config'
import { queryClient } from '@/lib/api'
import { useCart } from '@/lib/cart'
import { setSession, useSession } from '@/lib/session'

export function SiteHeader() {
  const t = useTranslations('nav')
  const session = useSession()
  const pathname = usePathname()
  const router = useRouter()
  const locale = useLocale()
  const { resolvedTheme, setTheme } = useTheme()
  const cartCount = useCart().reduce((sum, line) => sum + line.quantity, 0)

  const links = [
    { href: '/', label: t('catalog'), show: true },
    { href: '/merchants', label: t('merchants'), show: true },
    { href: '/playground', label: t('playground'), show: true },
    { href: '/orders', label: t('orders'), show: Boolean(session) },
    { href: '/wallet', label: t('wallet'), show: Boolean(session) },
    { href: '/seller', label: t('seller'), show: Boolean(session) },
    { href: '/admin', label: t('admin'), show: session?.user.role === 'ADMIN' },
  ].filter((link) => link.show)

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  const switchLocale = () => {
    const next = locale === 'en' ? 'vi' : 'en'
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`
    router.refresh()
  }

  const signOut = () => {
    setSession(null)
    queryClient.clear()
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <StoreIcon className="size-5 text-primary" />
          <span className="hidden sm:inline">{t('brand')}</span>
        </Link>
        <nav aria-label={t('main')} className="flex flex-1 items-center gap-1 overflow-x-auto">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={cn(
                'rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-muted',
                isActive(link.href) ? 'bg-muted font-medium' : 'text-muted-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="sm" onClick={switchLocale} aria-label={t('switchLanguage')}>
            {locale === 'en' ? 'VI' : 'EN'}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('toggleTheme')}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="dark:hidden" />
          </Button>
          <Link
            href="/cart"
            aria-label={t('cart', { count: cartCount })}
            className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'relative')}
          >
            <ShoppingCartIcon />
            {cartCount > 0 ? (
              <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">
                {cartCount}
              </span>
            ) : null}
          </Link>
          {session ? (
            <>
              <span className="hidden max-w-40 truncate text-xs text-muted-foreground lg:inline">
                {session.user.email}
              </span>
              <Button variant="ghost" size="icon-sm" onClick={signOut} aria-label={t('signOut')}>
                <LogOutIcon />
              </Button>
            </>
          ) : session === null ? (
            <Link href="/login" className={buttonVariants({ size: 'sm' })}>
              {t('signIn')}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  )
}
