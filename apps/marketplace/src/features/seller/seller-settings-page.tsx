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
import { Field, FieldDescription, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { useSignet } from '@/features/seller/components/signet-provider'
import { useConnectSignet } from '@/features/seller/hooks/use-connect-signet'
import { useDisconnectSignet } from '@/features/seller/hooks/use-disconnect-signet'
import { getErrorMessage } from '@/lib/api-error'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { ReactNode } from 'react'

function Row({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

export function SellerSettingsPage() {
  const t = useTranslations('seller.settings')
  const { merchant, business } = useSignet()
  const [apiKey, setApiKey] = useState('')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const connect = useConnectSignet()
  const disconnect = useDisconnectSignet()

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
          {business ? (
            <div className="space-y-4">
              <dl className="divide-y">
                <Row label={t('business')}>
                  <span className="font-medium">{business.name}</span>
                </Row>
                <Row label={t('businessId')}>
                  <CopyableText value={business.signetBusinessId} full />
                </Row>
                <Row label={t('merchantId')}>
                  <CopyableText value={merchant.signetMerchantId} full />
                </Row>
                <Row label={t('apiKey')}>
                  <span className="font-mono text-xs">•••• {business.apiKeyLast4}</span>
                </Row>
                <Row label={t('products')}>{business.productCount}</Row>
              </dl>
              <Button
                variant="destructive"
                disabled={disconnect.isPending}
                onClick={() =>
                  setConfirm({
                    title: t('disconnectTitle'),
                    description: t('disconnectConfirm', { name: business.name }),
                    confirmLabel: t('disconnect'),
                    destructive: true,
                    onConfirm: (close) => disconnect.mutate({}, { onSettled: close }),
                  })
                }
              >
                {t('disconnect')}
              </Button>
            </div>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                connect.mutate(
                  { body: { apiKey: apiKey.trim() } },
                  { onSuccess: () => setApiKey('') },
                )
              }}
            >
              <Field className="gap-1.5">
                <FieldLabel htmlFor="signet-api-key">{t('apiKey')}</FieldLabel>
                <Input
                  id="signet-api-key"
                  type="password"
                  autoComplete="off"
                  placeholder="sk_test_…"
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                />
                <FieldDescription className="text-xs">{t('apiKeyHint')}</FieldDescription>
              </Field>
              {connect.error ? (
                <p role="alert" className="text-sm text-destructive">
                  {getErrorMessage(connect.error)}
                </p>
              ) : null}
              <div>
                <Button type="submit" disabled={connect.isPending || apiKey.trim() === ''}>
                  {connect.isPending ? t('connecting') : t('connect')}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('wallets')}</CardTitle>
          <CardDescription>{t('walletsHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {business ? (
            <ul className="divide-y">
              {business.wallets.map((wallet) => (
                <li
                  key={`${wallet.network}-${wallet.address}`}
                  className="flex flex-wrap items-center gap-2 py-2.5"
                >
                  <Badge variant="outline">{wallet.network}</Badge>
                  <CopyableText value={wallet.address} full />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t('noWallets')}</p>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        action={confirm}
        pending={disconnect.isPending}
        onClose={() => setConfirm(null)}
      />
    </div>
  )
}
