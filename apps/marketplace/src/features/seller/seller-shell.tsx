'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { QueryState } from '@/components/query-state'
import { SectionNav } from '@/components/section-nav'
import { StatusBadge } from '@/components/status-badge'
import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { features } from '@/config/features'
import { RegisterBusinessForm } from '@/features/seller/components/register-business-form'
import { SellerContext } from '@/features/seller/components/seller-provider'
import { $api } from '@/lib/api'

import type { ReactNode } from 'react'

export function SellerShell({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslations('seller')
  const query = $api.useQuery('get', '/api/marketplace/seller/businesses')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const businesses = query.data?.data ?? []
  const business = businesses.find((item) => item.id === selectedId) ?? businesses[0]
  const businessItems = businesses.map((item) => ({
    label: item.name,
    value: item.id,
  }))

  return (
    <QueryState query={query}>
      {business ? (
        <SellerContext value={{ business, businesses, select: setSelectedId }}>
          <TablePageHeader
            title={t('title')}
            description={t('description')}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={business.status} />
                <Select
                  items={businessItems}
                  value={business.id}
                  onValueChange={(value) => setSelectedId(value)}
                >
                  <SelectTrigger className="w-[220px]" aria-label={t('selectBusiness')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {businessItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            }
          />
          <SectionNav
            label={t('title')}
            items={[
              { href: appPaths.seller.href, label: t('nav.overview') },
              { href: appPaths.seller.products.href, label: t('nav.products') },
              ...(features.ecommerce
                ? [
                    {
                      href: appPaths.seller.orders.href,
                      label: t('nav.orders'),
                    },
                  ]
                : []),
              {
                href: appPaths.seller.transactions.href,
                label: t('nav.transactions'),
              },
              { href: appPaths.seller.business.href, label: t('nav.business') },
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
          <TablePageHeader
            title={t('onboarding.title')}
            description={t('onboarding.description')}
          />
          <RegisterBusinessForm />
        </>
      )}
    </QueryState>
  )
}
