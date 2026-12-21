'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { cn } from '@workspace/ui/lib/utils'
import {
  ArrowRightIcon,
  CheckIcon,
  LockIcon,
  PackageIcon,
  ReceiptIcon,
  UnplugIcon,
  WalletIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { CopyableText } from '@/components/copyable-text'
import { appPaths } from '@/config/app-paths'
import { useDisconnectSignet } from '@/features/seller/hooks/use-disconnect-signet'
import { $api } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type SignetConnection = Schemas['SignetConnectionDto']
type ConnectedBusiness = NonNullable<SignetConnection['business']>

function Stat({
  icon: Icon,
  label,
  value,
  hint,
}: Readonly<{
  icon: LucideIcon
  label: string
  value: ReactNode
  hint: string
}>) {
  return (
    <div className="flex flex-col gap-1 bg-card p-5">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden />
        {label}
      </span>
      <span className="font-mono text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{hint}</span>
    </div>
  )
}

function Detail({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

function NextStep({
  done,
  title,
  hint,
  href,
  action,
}: Readonly<{
  done: boolean
  title: string
  hint: string
  href: string
  action: string
}>) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-full border',
          done ? 'border-primary bg-primary text-primary-foreground' : 'border-dashed',
        )}
      >
        {done ? <CheckIcon className="size-3.5" aria-hidden /> : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Link
        href={href}
        className={buttonVariants({
          variant: done ? 'ghost' : 'outline',
          size: 'sm',
        })}
      >
        {action}
        <ArrowRightIcon aria-hidden />
      </Link>
    </li>
  )
}

/** The connected business: status, key figures, identifiers, wallets and what to do next */
export function SignetOverview({
  merchant,
  business,
}: Readonly<{
  merchant: SignetConnection['merchant']
  business: ConnectedBusiness
}>) {
  const t = useTranslations('seller.settings')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const disconnect = useDisconnectSignet()
  const revenue = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/revenue', {
    params: { path: { businessId: business.id } },
  })
  const ownApi = $api.useQuery('get', '/api/marketplace/seller/businesses/{businessId}/products', {
    params: {
      path: { businessId: business.id },
      query: { productType: 'api', status: 'active', pageSize: 1 },
    },
  })
  const ownSlug = ownApi.data?.data[0]?.slug
  const settled = revenue.data?.settled ?? 0

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-xl border bg-card">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-primary/15 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center gap-4 p-6">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xl font-semibold text-primary">
            {business.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-48 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-semibold tracking-tight">{business.name}</h2>
              <Badge variant="secondary" className="gap-1.5">
                <span className="size-1.5 animate-pulse-dot rounded-full bg-signal" aria-hidden />
                {t('statusConnected')}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{t('connectedHint')}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge variant="outline">Base</Badge>
              <Badge variant="outline">USDC</Badge>
              <Badge variant="outline">x402</Badge>
            </div>
          </div>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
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
            <UnplugIcon aria-hidden />
            {t('disconnect')}
          </Button>
        </div>
        <div className="relative grid gap-px border-t bg-border sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            icon={PackageIcon}
            label={t('products')}
            value={business.productCount}
            hint={t('productsHint')}
          />
          <Stat
            icon={ReceiptIcon}
            label={t('revenue')}
            value={revenue.data ? formatUsdc(revenue.data.revenue) : '—'}
            hint={t('revenueHint')}
          />
          <Stat
            icon={CheckIcon}
            label={t('settled')}
            value={revenue.data ? settled.toLocaleString() : '—'}
            hint={t('settledHint')}
          />
          <Stat
            icon={WalletIcon}
            label={t('wallets')}
            value={business.wallets.length}
            hint={t('walletsStatHint')}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('details')}</CardTitle>
            <CardDescription>{t('detailsHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Detail label={t('businessId')}>
                <CopyableText value={business.signetBusinessId} full />
              </Detail>
              <Detail label={t('merchantId')}>
                <CopyableText value={merchant.signetMerchantId} full />
              </Detail>
              <Detail label={t('apiKey')}>
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono text-xs">•••• {business.apiKeyLast4}</span>
                  <Badge variant="outline" className="gap-1">
                    <LockIcon className="size-3" aria-hidden />
                    {t('encrypted')}
                  </Badge>
                </span>
              </Detail>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('wallets')}</CardTitle>
            <CardDescription>{t('walletsHint')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {business.wallets.map((wallet) => (
                <li
                  key={`${wallet.network}-${wallet.address}`}
                  className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <WalletIcon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <CopyableText value={wallet.address} full />
                  </div>
                  <Badge variant="outline" className="capitalize">
                    {wallet.network}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('nextSteps')}</CardTitle>
          <CardDescription>{t('nextStepsHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            <NextStep
              done={business.productCount > 0}
              title={t('next.upload.title')}
              hint={t('next.upload.hint')}
              href={appPaths.seller.products.href}
              action={t('next.upload.action')}
            />
            <NextStep
              done={settled > 0}
              title={t('next.test.title')}
              hint={t('next.test.hint')}
              href={appPaths.playground.getHref(ownSlug)}
              action={t('next.test.action')}
            />
            <NextStep
              done={settled > 0}
              title={t('next.track.title')}
              hint={t('next.track.hint')}
              href={appPaths.seller.transactions.href}
              action={t('next.track.action')}
            />
          </ul>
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
