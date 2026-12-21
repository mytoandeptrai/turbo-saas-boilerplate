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
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField, Mono } from '@/components/ui-kit'
import { useSeller } from '@/features/seller/context'
import { RegisterBusinessForm } from '@/features/seller/register-business-form'
import { api, errorMessage, invalidate } from '@/lib/api'

import type { Schemas } from '@/lib/api'

const NETWORKS = ['base-sepolia', 'base'] as const

function ProfileForm({ business }: Readonly<{ business: Schemas['BusinessDto'] }>) {
  const t = useTranslations('seller.business')
  const [form, setForm] = useState({
    name: business.name,
    category: business.category,
    description: business.description,
  })
  const update = api.useMutation('patch', '/api/marketplace/seller/businesses/{businessId}')

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        update.mutate(
          { params: { path: { businessId: business.id } }, body: form },
          {
            onSuccess: () => {
              toast.success(t('saved'))
              void invalidate('/api/marketplace/seller/businesses', '/api/marketplace/businesses')
            },
            onError: (error) => toast.error(errorMessage(error)),
          },
        )
      }}
    >
      <FormField label={t('name')} htmlFor="profile-name">
        <Input
          id="profile-name"
          required
          maxLength={80}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </FormField>
      <FormField label={t('category')} htmlFor="profile-category">
        <Input
          id="profile-category"
          maxLength={60}
          value={form.category}
          onChange={(event) => setForm({ ...form, category: event.target.value })}
        />
      </FormField>
      <FormField label={t('descriptionField')} htmlFor="profile-description">
        <Textarea
          id="profile-description"
          maxLength={500}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
      </FormField>
      <Button type="submit" className="w-fit" disabled={update.isPending}>
        {t('save')}
      </Button>
    </form>
  )
}

export default function SellerBusinessPage() {
  const t = useTranslations('seller.business')
  const { business, select } = useSeller()
  const addAccount = api.useMutation(
    'post',
    '/api/marketplace/seller/businesses/{businessId}/smart-accounts',
  )
  const missing = NETWORKS.filter((network) => !(network in business.smartAccounts))

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('profile')}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Remount when switching business so the form shows that business */}
          <ProfileForm key={business.id} business={business} />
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
                <Mono value={business.signetBusinessId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('merchantId')}</dt>
              <dd>
                <Mono value={business.merchantId} full />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{t('smartAccounts')}</dt>
              <dd className="mt-1 space-y-2">
                {Object.entries(business.smartAccounts).map(([network, address]) => (
                  <div key={network} className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{network}</Badge>
                    <Mono value={address} full />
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
                addAccount.mutate(
                  { params: { path: { businessId: business.id } }, body: { network } },
                  {
                    onSuccess: () => {
                      toast.success(t('accountAdded'))
                      void invalidate('/api/marketplace/seller/businesses')
                    },
                    onError: (error) => toast.error(errorMessage(error)),
                  },
                )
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
