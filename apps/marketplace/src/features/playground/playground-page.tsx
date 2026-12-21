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
import { Field, FieldDescription, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { cn } from '@workspace/ui/lib/utils'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { JsonBlock } from '@/components/json-block'
import { QueryState } from '@/components/query-state'
import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { env } from '@/config/env'
import { features } from '@/config/features'
import { useCurrentUser } from '@/hooks/use-has-role'
import { $api, apiClient } from '@/lib/api'
import { getErrorMessage } from '@/lib/api-error'
import { formatUsdc } from '@/lib/format'
import { invalidateByPath } from '@/lib/react-query'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { Schemas } from '@/lib/api'

type Scheme = 'exact' | 'credit'

/** Failures the mock Signet and the mock data source can stage on request */
const SIMULATIONS = ['none', 'upstream_error', 'verify_failure', 'settle_failure'] as const
type Simulation = (typeof SIMULATIONS)[number]

interface Exchange {
  id: number
  step: 'challenge' | 'sign' | 'paid' | 'replay'
  request: string
  status: number
  headers: Record<string, string>
  body: unknown
  receipt?: unknown
}

const SHOWN_HEADERS = ['x-cache', 'idempotent-replayed']

function decodeReceipt(header: string | null): unknown {
  if (!header) return undefined
  try {
    return JSON.parse(atob(header)) as unknown
  } catch {
    return undefined
  }
}

async function callGateway(
  product: Schemas['CatalogProductDto'],
  options: { payment?: string; idempotencyKey?: string; value?: string; simulateFailure: boolean },
): Promise<Omit<Exchange, 'id' | 'step'>> {
  const suffix = product.dynamic && options.value ? `/${encodeURIComponent(options.value)}` : ''
  const path = `${product.endpoint ?? ''}${suffix}${options.simulateFailure ? '?simulate=upstream_error' : ''}`
  const headers: Record<string, string> = {}
  if (options.payment) headers['X-PAYMENT'] = options.payment
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey

  const response = await fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, { headers })
  // A paid call adds a transaction and may change a credit balance
  if (options.payment) void invalidateByPath('/api/marketplace')
  const shown = Object.fromEntries(
    SHOWN_HEADERS.flatMap((name) => {
      const value = response.headers.get(name)
      return value ? [[name, value]] : []
    }),
  )
  const requestHeaders = Object.entries(headers)
    .map(([name, value]) => `\n${name}: ${value.length > 48 ? `${value.slice(0, 48)}…` : value}`)
    .join('')
  return {
    request: `GET ${path}${requestHeaders}`,
    status: response.status,
    headers: shown,
    body: (await response.json().catch(() => null)) as unknown,
    receipt: decodeReceipt(response.headers.get('x-payment-response')),
  }
}

function statusTone(status: number) {
  if (status < 300) return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
  if (status === 402) return 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
  return 'bg-destructive/15 text-destructive'
}

function Playground() {
  const t = useTranslations('playground')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const user = useCurrentUser()
  const initial = useSearchParams().get('product')
  const products = $api.useQuery('get', '/api/marketplace/products', {
    params: { query: { productType: 'api', pageSize: 100 } },
  })

  const [slug, setSlug] = useState(initial ?? '')
  const [scheme, setScheme] = useState<Scheme>('exact')
  const [simulation, setSimulation] = useState<Simulation>('none')
  const simulateFailure = simulation === 'upstream_error'
  const [typedValue, setTypedValue] = useState<string | null>(null)
  const [payment, setPayment] = useState<{ header: string; key: string } | null>(null)
  const [log, setLog] = useState<Exchange[]>([])
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  const product =
    products.data?.data.find((item) => item.slug === slug) ?? products.data?.data[0] ?? null
  const productItems = (products.data?.data ?? []).map((item) => ({
    label: `${item.name} — ${formatUsdc(item.price)}`,
    value: item.slug,
  }))
  const pathValue = typedValue ?? product?.dynamicExamples[0] ?? ''
  const simulationItems = SIMULATIONS.map((item) => ({
    label: t(`simulation.${item}`),
    value: item,
  }))
  const schemeItems = [
    { label: t('schemeOption.exact'), value: 'exact', disabled: false },
    {
      label: t('schemeOption.credit', { count: product?.credits ?? 0 }),
      value: 'credit',
      disabled: !product?.credits,
    },
  ]
  const hasChallenge = log.some((entry) => entry.step === 'challenge')
  const wasPaid = log.some((entry) => entry.step === 'paid' && entry.status === 200)

  const reset = () => {
    setLog([])
    setPayment(null)
    setFailure(null)
  }

  const run = async (
    step: Exchange['step'],
    action: () => Promise<Omit<Exchange, 'id' | 'step'>>,
  ) => {
    setBusy(true)
    setFailure(null)
    try {
      const exchange = await action()
      setLog((entries) => [...entries, { ...exchange, id: entries.length + 1, step }])
    } catch (error) {
      setFailure(getErrorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  const sign = async (target: Schemas['CatalogProductDto']) => {
    const { data } = await apiClient.POST('/api/marketplace/agent/sign', {
      body: {
        slug: target.slug,
        scheme,
        ...(simulation === 'verify_failure' || simulation === 'settle_failure'
          ? { simulate: simulation }
          : {}),
      },
    })
    if (!data) throw new Error('Signing failed')
    // One idempotency key per signed payment: a retry is safe, a replay is detected
    setPayment({ header: data.header, key: crypto.randomUUID() })
    return {
      request: `POST /api/marketplace/agent/sign\n${JSON.stringify({ slug: target.slug, scheme })}`,
      status: 200,
      headers: {},
      body: data.payment,
    }
  }

  return (
    <>
      <TablePageHeader title={t('title')} description={t('description')} />
      <QueryState query={products} isEmpty={products.data?.data.length === 0}>
        {product ? (
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <Card className="h-fit">
              <CardHeader>
                <CardTitle>{t('setup')}</CardTitle>
                <CardDescription>{t('setupHint')}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4">
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="product">{t('product')}</FieldLabel>
                  <Select
                    items={productItems}
                    value={product.slug}
                    onValueChange={(value) => {
                      if (!value) return
                      setSlug(value)
                      setTypedValue(null)
                      reset()
                    }}
                  >
                    <SelectTrigger id="product" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {productItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                {product.dynamic ? (
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="value">{t('value')}</FieldLabel>
                    <Input
                      id="value"
                      value={pathValue}
                      onChange={(event) => {
                        setTypedValue(event.target.value)
                        reset()
                      }}
                    />
                    <FieldDescription className="text-xs">
                      {product.dynamicExamples.length > 0
                        ? t('valueHint', { examples: product.dynamicExamples.join(', ') })
                        : t('valueRequired')}
                    </FieldDescription>
                  </Field>
                ) : null}
                {features.credits ? (
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="scheme">{t('scheme')}</FieldLabel>
                    <Select
                      items={schemeItems}
                      value={scheme}
                      onValueChange={(value) => {
                        setScheme(value === 'credit' ? 'credit' : 'exact')
                        setPayment(null)
                      }}
                    >
                      <SelectTrigger id="scheme" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {schemeItems.map((item) => (
                          <SelectItem key={item.value} value={item.value} disabled={item.disabled}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription className="text-xs">
                      {t(`schemeHint.${scheme}`)}
                    </FieldDescription>
                  </Field>
                ) : null}
                <Field className="gap-1.5">
                  <FieldLabel htmlFor="simulate">{t('simulate')}</FieldLabel>
                  <Select
                    items={simulationItems}
                    value={simulation}
                    onValueChange={(next) => {
                      setSimulation((next as Simulation | null) ?? 'none')
                      setPayment(null)
                    }}
                  >
                    <SelectTrigger id="simulate" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {simulationItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription className="text-xs">
                    {t(`simulationHint.${simulation}`)}
                  </FieldDescription>
                </Field>

                <ol className="grid gap-2 border-t pt-4">
                  <li>
                    <Button
                      className="w-full justify-start"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run('challenge', () =>
                          callGateway(product, { value: pathValue, simulateFailure: false }),
                        )
                      }
                    >
                      1. {t('step.challenge')}
                    </Button>
                  </li>
                  <li>
                    {user ? (
                      <Button
                        className="w-full justify-start"
                        variant="outline"
                        disabled={busy || !hasChallenge}
                        onClick={() => void run('sign', () => sign(product))}
                      >
                        2. {t('step.sign')}
                      </Button>
                    ) : (
                      <Link
                        href={appPaths.auth.login.getHref(
                          appPaths.playground.getHref(product.slug),
                        )}
                        className={cn(
                          buttonVariants({ variant: 'outline' }),
                          'w-full justify-start',
                        )}
                      >
                        2. {t('signInToSign')}
                      </Link>
                    )}
                  </li>
                  <li>
                    <Button
                      className="w-full justify-start"
                      disabled={busy || !payment}
                      onClick={() => {
                        if (!payment) return
                        setConfirm({
                          title: tf('paidRequest.title'),
                          description: tf('paidRequest.description', { name: product.name }),
                          confirmLabel: tf('paidRequest.confirm'),
                          onConfirm: (close) =>
                            void run('paid', () =>
                              callGateway(product, {
                                payment: payment.header,
                                idempotencyKey: payment.key,
                                value: pathValue,
                                simulateFailure,
                              }),
                            ).finally(close),
                        })
                      }}
                    >
                      3. {t('step.paid')}
                    </Button>
                  </li>
                  <li>
                    <Button
                      className="w-full justify-start"
                      variant="outline"
                      disabled={busy || !payment || !wasPaid}
                      onClick={() => {
                        if (!payment) return
                        void run('replay', () =>
                          callGateway(product, {
                            payment: payment.header,
                            idempotencyKey: crypto.randomUUID(),
                            value: pathValue,
                            simulateFailure: false,
                          }),
                        )
                      }}
                    >
                      4. {t('step.replay')}
                    </Button>
                  </li>
                </ol>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy || log.length === 0}
                  onClick={reset}
                >
                  {t('reset')}
                </Button>
              </CardContent>
            </Card>

            <ConfirmDialog action={confirm} pending={busy} onClose={() => setConfirm(null)} />

            <div className="space-y-4" aria-live="polite">
              {failure ? (
                <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm">
                  {failure}
                </p>
              ) : null}
              {log.length === 0 ? (
                <div className="rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground">
                  {t('emptyLog')}
                </div>
              ) : null}
              {log.map((entry) => (
                <Card key={entry.id}>
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                      <span>
                        {entry.id}. {t(`step.${entry.step}`)}
                      </span>
                      <Badge className={cn('border-transparent', statusTone(entry.status))}>
                        HTTP {entry.status}
                      </Badge>
                      {Object.entries(entry.headers).map(([name, value]) => (
                        <Badge key={name} variant="outline">
                          {name}: {value}
                        </Badge>
                      ))}
                    </CardTitle>
                    <CardDescription>{t(`explain.${explainKey(entry)}`)}</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <JsonBlock value={entry.request} />
                    <JsonBlock value={entry.body} />
                    {entry.receipt ? (
                      <div className="space-y-1.5">
                        <p className="text-sm font-medium">{t('receipt')}</p>
                        <JsonBlock value={entry.receipt} />
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : null}
      </QueryState>
    </>
  )
}

/** Picks the explanation that matches what the gateway actually answered */
function explainKey(
  entry: Exchange,
): 'signed' | 'ok' | 'replayed' | 'paymentRequired' | 'conflict' | 'upstream' | 'other' {
  if (entry.step === 'sign') return 'signed'
  if (entry.headers['idempotent-replayed']) return 'replayed'
  if (entry.status < 300) return 'ok'
  if (entry.status === 402) return 'paymentRequired'
  if (entry.status === 409) return 'conflict'
  if (entry.status === 502 || entry.status === 503) return 'upstream'
  return 'other'
}

export function PlaygroundPage() {
  return (
    <Suspense>
      <Playground />
    </Suspense>
  )
}
