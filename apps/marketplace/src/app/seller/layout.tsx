'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { AuthGuard } from '@/components/auth-guard'
import { SectionNav } from '@/components/section-nav'
import { NativeSelect, PageHeader, QueryState, StatusBadge } from '@/components/ui-kit'
import { SellerContext } from '@/features/seller/context'
import { RegisterBusinessForm } from '@/features/seller/register-business-form'
import { api } from '@/lib/api'

import type { ReactNode } from 'react'

function SellerShell({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslations('seller')
  const query = api.useQuery('get', '/api/marketplace/seller/businesses')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const businesses = query.data?.data ?? []
  const business = businesses.find((item) => item.id === selectedId) ?? businesses[0]

  return (
    <QueryState query={query}>
      {business ? (
        <SellerContext value={{ business, businesses, select: setSelectedId }}>
          <PageHeader
            title={t('title')}
            description={t('description')}
            actions={
              <>
                <StatusBadge status={business.status} />
                <NativeSelect
                  aria-label={t('selectBusiness')}
                  value={business.id}
                  onChange={(event) => setSelectedId(event.target.value)}
                >
                  {businesses.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </NativeSelect>
              </>
            }
          />
          <SectionNav
            label={t('title')}
            items={[
              { href: '/seller', label: t('nav.overview') },
              { href: '/seller/products', label: t('nav.products') },
              { href: '/seller/orders', label: t('nav.orders') },
              { href: '/seller/transactions', label: t('nav.transactions') },
              { href: '/seller/business', label: t('nav.business') },
            ]}
          />
          {business.status === 'active' ? null : (
            <p
              role="status"
              className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm"
            >
              {t(`notice.${business.status}`)}
            </p>
          )}
          {children}
        </SellerContext>
      ) : (
        <>
          <PageHeader title={t('onboarding.title')} description={t('onboarding.description')} />
          <RegisterBusinessForm />
        </>
      )}
    </QueryState>
  )
}

export default function SellerLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <AuthGuard>
      <SellerShell>{children}</SellerShell>
    </AuthGuard>
  )
}
