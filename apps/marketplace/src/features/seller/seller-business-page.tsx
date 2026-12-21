'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { useTranslations } from 'next-intl'

import { CopyableText } from '@/components/copyable-text'
import { BusinessProfileForm } from '@/features/seller/components/business-profile-form'
import { RegisterBusinessForm } from '@/features/seller/components/register-business-form'
import { useSeller } from '@/features/seller/components/seller-provider'
import { useAddSmartAccount } from '@/features/seller/hooks/use-add-smart-account'

const NETWORKS = ['base-sepolia', 'base'] as const

export function SellerBusinessPage() {
  const t = useTranslations('seller.business')
  const { business, select } = useSeller()
  const addAccount = useAddSmartAccount()
  const missing = NETWORKS.filter((network) => !(network in business.smartAccounts))

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('profile')}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Remount when switching business so the form shows that business */}
          <BusinessProfileForm key={business.id} business={business} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('identity')}</CardTitle>
          <CardDescription>{t('identityHint')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <dl className="grid gap-3">
            <div>
              <dt className="text-muted-foreground">{t('businessId')}</dt>
              <dd>
                <CopyableText value={business.signetBusinessId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('merchantId')}</dt>
              <dd>
                <CopyableText value={business.merchantId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('smartAccounts')}</dt>
              <dd className="mt-1 space-y-2">
                {Object.entries(business.smartAccounts).map(([network, address]) => (
                  <div key={network} className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{network}</Badge>
                    <CopyableText value={address} full />
                  </div>
                ))}
              </dd>
            </div>
          </dl>
          {missing.map((network) => (
            <Button
              key={network}
              variant="outline"
              size="sm"
              disabled={addAccount.isPending}
              onClick={() =>
                addAccount.mutate({
                  params: { path: { businessId: business.id } },
                  body: { network },
                })
              }
            >
              {t('addAccount', { network })}
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>{t('another')}</CardTitle>
        </CardHeader>
        <CardContent>
          <RegisterBusinessForm onCreated={select} />
        </CardContent>
      </Card>
    </div>
  )
}
