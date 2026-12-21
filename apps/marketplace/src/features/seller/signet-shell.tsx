'use client'

import { Badge } from '@workspace/ui/components/badge'
import { useTranslations } from 'next-intl'

import { QueryState } from '@/components/query-state'
import { SectionNav } from '@/components/section-nav'
import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { SignetContext } from '@/features/seller/components/signet-provider'
import { $api } from '@/lib/api'

import type { ReactNode } from 'react'

/** Seller area of a merchant that sells through one connected Signet business */
export function SignetShell({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslations('seller')
  const query = $api.useQuery('get', '/api/marketplace/seller/signet')
  const connection = query.data

  return (
    <QueryState query={query}>
      {connection ? (
        <SignetContext value={connection}>
          <TablePageHeader
            title={connection.merchant.name}
            description={t('settings.shellDescription')}
            actions={
              connection.business ? (
                <Badge variant="secondary" className="max-w-64 truncate">
                  {t('settings.connectedTo', { name: connection.business.name })}
                </Badge>
              ) : (
                <Badge variant="outline">{t('settings.notConnected')}</Badge>
              )
            }
          />
          <SectionNav
            label={t('title')}
            items={[
              { href: appPaths.seller.settings.href, label: t('nav.settings') },
              { href: appPaths.seller.products.href, label: t('nav.products') },
              { href: appPaths.seller.transactions.href, label: t('nav.transactions') },
            ]}
          />
          {children}
        </SignetContext>
      ) : null}
    </QueryState>
  )
}
