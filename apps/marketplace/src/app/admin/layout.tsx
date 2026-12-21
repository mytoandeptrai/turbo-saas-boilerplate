'use client'

import { useTranslations } from 'next-intl'

import { AuthGuard } from '@/components/auth-guard'
import { SectionNav } from '@/components/section-nav'
import { PageHeader } from '@/components/ui-kit'

import type { ReactNode } from 'react'

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslations('admin')
  return (
    <AuthGuard adminOnly>
      <PageHeader title={t('title')} description={t('description')} />
      <SectionNav
        label={t('title')}
        items={[
          { href: '/admin', label: t('nav.report') },
          { href: '/admin/merchants', label: t('nav.merchants') },
          { href: '/admin/products', label: t('nav.products') },
          { href: '/admin/providers', label: t('nav.providers') },
          { href: '/admin/transactions', label: t('nav.transactions') },
          { href: '/admin/reconciliation', label: t('nav.reconciliation') },
          { href: '/admin/settings', label: t('nav.settings') },
        ]}
      />
      {children}
    </AuthGuard>
  )
}
