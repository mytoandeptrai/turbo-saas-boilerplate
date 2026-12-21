'use client'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import { cn } from '@workspace/ui/lib/utils'
import { LogOutIcon, MoonIcon, ShoppingCartIcon, StoreIcon, SunIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { useCurrentUser } from '@/hooks/use-has-role'
import { useLogout } from '@/hooks/use-logout'
import { LOCALE_COOKIE } from '@/i18n/config'
import { useCart } from '@/lib/cart'
import { ROLES } from '@/lib/rbac'

export function SiteHeader() {
  const t = useTranslations('nav')
  const user = useCurrentUser()
  const signOut = useLogout()
  const pathname = usePathname()
  const router = useRouter()
  const locale = useLocale()
  const { resolvedTheme, setTheme } = useTheme()
  const cartCount = useCart().reduce((sum, line) => sum + line.quantity, 0)

  const links = [
    { href: appPaths.catalog.href, label: t('catalog'), show: true },
    { href: appPaths.merchants.href, label: t('merchants'), show: features.multiMerchant },
    { href: appPaths.playground.href, label: t('playground'), show: true },
    { href: appPaths.orders.href, label: t('orders'), show: Boolean(user) && features.ecommerce },
    { href: appPaths.wallet.href, label: t('wallet'), show: Boolean(user) && features.credits },
    { href: appPaths.seller.href, label: t('seller'), show: Boolean(user) },
    {
      href: appPaths.admin.href,
      label: t('admin'),
      show: user?.role === ROLES.ADMIN && features.accounting,
    },
  ].filter((link) => link.show)

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))

  const switchLocale = () => {
    const next = locale === 'en' ? 'vi' : 'en'
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-4">
        <Link href={appPaths.home.href} className="flex shrink-0 items-center gap-2 font-semibold">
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
          {features.ecommerce ? (
            <Link
              href={appPaths.cart.href}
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
          ) : null}
          {user ? (
            <>
              <span className="hidden max-w-40 truncate text-xs text-muted-foreground lg:inline">
                {user.email}
              </span>
              <Button variant="ghost" size="icon-sm" onClick={signOut} aria-label={t('signOut')}>
                <LogOutIcon />
              </Button>
            </>
          ) : (
            <Link href={appPaths.auth.login.href} className={buttonVariants({ size: 'sm' })}>
              {t('signIn')}
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
