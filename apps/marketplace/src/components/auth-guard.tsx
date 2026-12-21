'use client'

import { Skeleton } from '@workspace/ui/components/skeleton'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { useSession } from '@/lib/session'

import type { ReactNode } from 'react'

/** Redirects signed-out visitors to /login and blocks non-admins from admin pages */
export function AuthGuard({
  children,
  adminOnly = false,
}: Readonly<{ children: ReactNode; adminOnly?: boolean }>) {
  const session = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const t = useTranslations('auth')

  useEffect(() => {
    if (session === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
  }, [session, router, pathname])

  if (!session) return <Skeleton className="h-40 w-full" />
  if (adminOnly && session.user.role !== 'ADMIN') {
    return (
      <div role="alert" className="rounded-md border border-dashed p-10 text-center text-sm">
        {t('adminOnly')}
      </div>
    )
  }
  return children
}
