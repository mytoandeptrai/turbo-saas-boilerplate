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
import { FlaskConicalIcon, LinkIcon, RepeatIcon, WalletIcon } from 'lucide-react'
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
import type { ReactNode } from 'react'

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
  options: {
    payment?: string
    idempotencyKey?: string
    value?: string
    simulateFailure: boolean
  },
): Promise<Omit<Exchange, 'id' | 'step'>> {
  const suffix = product.dynamic && options.value ? `/${encodeURIComponent(options.value)}` : ''
  const path = `${product.endpoint ?? ''}${suffix}${options.simulateFailure ? '?simulate=upstream_error' : ''}`
  const headers: Record<string, string> = {}
  if (options.payment) headers['X-PAYMENT'] = options.payment
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey

  const response = await fetch(`${env.NEXT_PUBLIC_API_URL}${path}`, {
    headers,
  })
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
  const [payment, setPayment] = useState<{
    header: string
    key: string
    settled: boolean
  } | null>(null)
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
    setPayment({
      header: data.header,
      key: crypto.randomUUID(),
      settled: false,
    })
    return {
      request: `POST /api/marketplace/agent/sign\n${JSON.stringify({ slug: target.slug, scheme })}`,
      status: 200,
      headers: {},
      body: data.payment,
    }
  }

  return (
    <>
      <TablePageHeader
        title={t('title')}
        description={t('description')}
        actions={
          <Badge className="border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400">
            <FlaskConicalIcon />
            {t('sandbox.badge')}
          </Badge>
        }
      />
      <section
        aria-label={t('sandbox.title')}
        className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-400">
            <FlaskConicalIcon className="size-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <h2 className="font-semibold">{t('sandbox.title')}</h2>
            <p className="text-sm text-muted-foreground">{t('sandbox.body')}</p>
          </div>
        </div>
        <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
          {(
            [
              ['wallet', WalletIcon],
              ['chain', LinkIcon],
              ['free', RepeatIcon],
            ] as const
          ).map(([key, Icon]) => (
            <li key={key} className="flex items-center gap-2 rounded-md bg-background/70 px-3 py-2">
              <Icon className="size-4 shrink-0 text-amber-700 dark:text-amber-400" />
              {t(`sandbox.points.${key}`)}
            </li>
          ))}
        </ul>
      </section>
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
                        ? t('valueHint', {
                            examples: product.dynamicExamples.join(', '),
                          })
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
                <dl className="grid gap-1.5 rounded-md border border-dashed p-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{t('price')}</dt>
                    <dd className="font-medium">
                      {scheme === 'credit'
                        ? t('creditPrice', { count: product.credits ?? 0 })
                        : formatUsdc(product.price)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{t('payer')}</dt>
                    <dd className="font-medium">
                      {scheme === 'credit' ? t('ownCredits') : t('demoWallet')}
                    </dd>
                  </div>
                </dl>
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

                <ol className="grid gap-3 border-t pt-4">
                  <li>
                    <Button
                      className="w-full justify-start"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        void run('challenge', () =>
                          callGateway(product, {
                            value: pathValue,
                            simulateFailure: false,
                          }),
                        )
                      }
                    >
                      1. {t('step.challenge')}
                    </Button>
                    <StepHint>{t('stepHint.challenge')}</StepHint>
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
                    <StepHint>{t('stepHint.sign')}</StepHint>
                  </li>
                  <li>
                    <Button
                      className="w-full justify-start"
                      disabled={busy || !payment}
                      onClick={() => {
                        if (!payment) return
                        setConfirm({
                          title: tf('paidRequest.title'),
                          description:
                            scheme === 'credit'
                              ? tf('paidRequest.descriptionCredit', {
                                  name: product.name,
                                  count: product.credits ?? 0,
                                })
                              : tf('paidRequest.description', { name: product.name }),
                          confirmLabel: tf('paidRequest.confirm'),
                          onConfirm: (close) =>
                            void run('paid', async () => {
                              const exchange = await callGateway(product, {
                                payment: payment.header,
                                idempotencyKey: payment.key,
                                value: pathValue,
                                simulateFailure,
                              })
                              // Only a payment that settled can be replayed
                              if (exchange.status === 200) {
                                setPayment((current) =>
                                  current?.key === payment.key
                                    ? { ...current, settled: true }
                                    : current,
                                )
                              }
                              return exchange
                            }).finally(close),
                        })
                      }}
                    >
                      3. {t('step.paid')}
                    </Button>
                    <StepHint>{t('stepHint.paid')}</StepHint>
                  </li>
                  <li>
                    <Button
                      className="w-full justify-start"
                      variant="outline"
                      disabled={busy || !payment?.settled}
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
                    <StepHint>{t('stepHint.replay')}</StepHint>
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
                      {entry.receipt ? (
                        <Badge className="border-transparent bg-amber-500/15 text-amber-700 dark:text-amber-400">
                          <FlaskConicalIcon />
                          {t('sandbox.badge')}
                        </Badge>
                      ) : null}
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

function StepHint({ children }: Readonly<{ children: ReactNode }>) {
  return <p className="mt-1 px-1 text-xs text-muted-foreground">{children}</p>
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
