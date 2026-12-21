'use client'

import { useTranslations } from 'next-intl'

import { SectionNav } from '@/components/section-nav'
import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { useHasRole } from '@/hooks/use-has-role'
import { ROLES } from '@/lib/rbac'

export function AdminShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const t = useTranslations('admin')
  const ta = useTranslations('auth')
  const isAdmin = useHasRole(ROLES.ADMIN)

  if (!isAdmin) {
    return (
      <div role="alert" className="rounded-md border border-dashed p-10 text-center text-sm">
        {ta('adminOnly')}
      </div>
    )
  }

  return (
    <>
      <TablePageHeader title={t('title')} description={t('description')} />
      <SectionNav
        label={t('title')}
        items={[
          { href: appPaths.admin.href, label: t('nav.report') },
          { href: appPaths.admin.merchants.href, label: t('nav.merchants') },
          { href: appPaths.admin.products.href, label: t('nav.products') },
          { href: appPaths.admin.providers.href, label: t('nav.providers') },
          { href: appPaths.admin.transactions.href, label: t('nav.transactions') },
          { href: appPaths.admin.reconciliation.href, label: t('nav.reconciliation') },
          { href: appPaths.admin.settings.href, label: t('nav.settings') },
        ]}
      />
      {children}
    </>
  )
}
