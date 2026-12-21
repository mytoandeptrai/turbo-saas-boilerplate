'use client'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@workspace/ui/components/dialog'
import { Input } from '@workspace/ui/components/input'
import { cn } from '@workspace/ui/lib/utils'
import { FlaskConicalIcon, PlayIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRef, useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { JsonBlock } from '@/components/json-block'
import { appPaths } from '@/config/app-paths'
import { env } from '@/config/env'
import { useCurrentUser } from '@/hooks/use-has-role'
import { apiClient } from '@/lib/api'
import { getErrorMessage } from '@/lib/api-error'
import { formatUsdc } from '@/lib/format'
import { invalidateByPath } from '@/lib/react-query'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'

interface Result {
  status: number
  body: unknown
  receipt?: unknown
}

function decodeReceipt(header: string | null): unknown {
  if (!header) return undefined
  try {
    return JSON.parse(atob(header)) as unknown
  } catch {
    return undefined
  }
}

async function call(endpoint: string, headers: Record<string, string> = {}): Promise<Result> {
  const response = await fetch(`${env.NEXT_PUBLIC_API_URL}${endpoint}`, {
    headers,
  })
  return {
    status: response.status,
    body: (await response.json().catch(() => null)) as unknown,
    receipt: decodeReceipt(response.headers.get('x-payment-response')),
  }
}

function statusTone(status: number) {
  if (status < 300) return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
  if (status === 402) return 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
  return 'bg-destructive/15 text-destructive'
}

/** Calls a data API from wherever it is listed: the 402 challenge first, then a paid call */
export function TryIt({
  product,
  size = 'sm',
  className,
}: Readonly<{
  product: Schemas['CatalogProductDto']
  size?: 'sm' | 'lg'
  className?: string
}>) {
  const t = useTranslations('tryIt')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const user = useCurrentUser()
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  // A dynamic product needs a value in the path; the listing's first example is the default
  const [value, setValue] = useState(product.dynamicExamples[0] ?? '')
  const pathValue = product.dynamic ? value.trim() : ''
  const endpoint = `${product.endpoint ?? ''}${pathValue ? `/${encodeURIComponent(pathValue)}` : ''}`
  const missingValue = product.dynamic && !pathValue
  // A signed payment is kept until the gateway answers, so a retry after a lost
  // response replays the same authorization instead of paying a second time
  const pending = useRef<{ header: string; key: string; payer: string } | null>(null)

  const run = async (action: () => Promise<Result>) => {
    setBusy(true)
    setFailure(null)
    try {
      setResult(await action())
    } catch (error) {
      setFailure(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const pay = () =>
    run(async () => {
      const payer = user?.id
      if (!payer) throw new Error('Not signed in')
      // An authorization signed for another account is never replayed
      if (pending.current?.payer !== payer) {
        const { data } = await apiClient.POST('/api/marketplace/agent/sign', {
          body: { slug: product.slug, scheme: 'exact' },
        })
        if (!data) throw new Error('Signing failed')
        // The button promised the listed price: never settle a different one
        if (data.payment.value !== product.price) {
          void invalidateByPath('/api/marketplace/products')
          throw new Error(t('priceChanged', { price: formatUsdc(data.payment.value) }))
        }
        pending.current = {
          header: data.header,
          key: crypto.randomUUID(),
          payer,
        }
      }
      const paid = await call(endpoint, {
        'X-PAYMENT': pending.current.header,
        'Idempotency-Key': pending.current.key,
      })
      pending.current = null
      void invalidateByPath('/api/marketplace')
      return paid
    })

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open && !missingValue) void run(() => call(endpoint))
        else setResult(null)
      }}
    >
      <DialogTrigger
        render={<Button size={size} variant="outline" className={cn('relative z-10', className)} />}
      >
        <PlayIcon />
        {t('button')}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {product.name}
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
              <FlaskConicalIcon className="size-3" />
              {t('sandbox')}
            </span>
          </DialogTitle>
          <DialogDescription>
            {t('description', { price: formatUsdc(product.price) })}
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 space-y-3">
          {product.dynamic ? (
            <form
              className="flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault()
                if (!missingValue) void run(() => call(endpoint))
              }}
            >
              <label className="grid flex-1 gap-1 text-sm font-medium">
                {t('value')}
                <Input
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value)
                    // A payment signed for another value must not answer this one
                    pending.current = null
                    setResult(null)
                  }}
                />
              </label>
              <Button type="submit" variant="outline" disabled={busy || missingValue}>
                {t('check')}
              </Button>
            </form>
          ) : null}
          <div className="flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-xs">
            <span className="font-semibold text-signal">GET</span>
            <span className="truncate">{endpoint}</span>
            {result ? (
              <span
                className={cn(
                  'ml-auto shrink-0 rounded px-1.5 py-0.5 font-semibold',
                  statusTone(result.status),
                )}
              >
                {result.status}
              </span>
            ) : null}
          </div>
          {failure ? (
            <p role="alert" className="text-sm text-destructive">
              {failure}
            </p>
          ) : null}
          {result ? (
            <>
              <p className="text-sm text-muted-foreground">
                {result.status === 402 ? t('challengeHint') : null}
                {result.status === 200 ? t('paidHint') : null}
              </p>
              <JsonBlock value={result.body} className="max-h-64" />
              {result.receipt ? (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">{t('receipt')}</p>
                  <JsonBlock value={result.receipt} className="max-h-40" />
                </div>
              ) : null}
            </>
          ) : busy ? (
            <div className="h-40 animate-pulse rounded-md bg-muted" />
          ) : (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              {t('valueNeeded')}
            </p>
          )}
        </div>
        <DialogFooter>
          <Link
            href={appPaths.playground.getHref(product.slug)}
            className={buttonVariants({ variant: 'ghost' })}
          >
            {t('openPlayground')}
          </Link>
          {user ? (
            <Button
              disabled={busy || !result}
              onClick={() =>
                setConfirm({
                  title: tf('paidCall.title'),
                  description: tf('paidCall.description', {
                    name: product.name,
                    amount: formatUsdc(product.price),
                  }),
                  confirmLabel: t('pay', { price: formatUsdc(product.price) }),
                  onConfirm: (close) => void pay().finally(close),
                })
              }
            >
              {busy ? t('calling') : t('pay', { price: formatUsdc(product.price) })}
            </Button>
          ) : (
            <Link
              href={appPaths.auth.login.getHref(appPaths.products.detail.getHref(product.slug))}
              className={buttonVariants()}
            >
              {t('signInToPay')}
            </Link>
          )}
        </DialogFooter>
        <ConfirmDialog action={confirm} pending={busy} onClose={() => setConfirm(null)} />
      </DialogContent>
    </Dialog>
  )
}
