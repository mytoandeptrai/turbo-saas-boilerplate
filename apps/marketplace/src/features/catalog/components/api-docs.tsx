'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { cn } from '@workspace/ui/lib/utils'
import { ShieldCheckIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'

import { CopyableText } from '@/components/copyable-text'
import { JsonBlock } from '@/components/json-block'
import { Sparkline } from '@/components/sparkline'
import { env } from '@/config/env'
import { CopyBox } from '@/features/catalog/components/copy-box'
import { useTimeAgo } from '@/hooks/use-time-ago'
import { $api } from '@/lib/api'
import { describeFields } from '@/lib/describe-fields'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

type Product = Schemas['CatalogProductDto']

/** The example is the seller's text: nothing in it may end a quoted string or reach a shell */
const pathSegment = (value: string) =>
  encodeURIComponent(value).replaceAll(
    /[!'()*]/g,
    (char) => `%${char.codePointAt(0)!.toString(16).toUpperCase()}`,
  )

/** Callable URL; a dynamic product shows its first example value in the path */
function endpointOf(product: Product): string {
  const example = product.dynamic ? product.dynamicExamples[0] : undefined
  const segment = product.dynamic ? `/${example ? pathSegment(example) : '{value}'}` : ''
  return `${env.NEXT_PUBLIC_API_URL}${product.endpoint ?? ''}${segment}`
}

function codeSamples(product: Product) {
  const url = endpointOf(product)
  const sign = `${env.NEXT_PUBLIC_API_URL}/api/marketplace/agent/sign`
  return {
    curl: `# 1. Ask for the price: answers 402 with the payment requirements
curl -i ${url}

# 2. Sign the payment (sandbox agent wallet)
PAYMENT=$(curl -s -X POST ${sign} \\
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \\
  -d '{"slug":"${product.slug}","scheme":"exact"}' | jq -r .header)

# 3. Repeat the call with the payment: 200 with the data and a receipt
curl -i ${url} \\
  -H "X-PAYMENT: $PAYMENT" -H "Idempotency-Key: $(uuidgen)"`,
    typescript: `const url = '${url}'

// 1. Ask for the price
const challenge = await fetch(url)
if (challenge.status !== 402) throw new Error('Expected a payment challenge')
const { accepts } = await challenge.json()

// 2. Sign the payment (sandbox agent wallet)
const { header } = await fetch('${sign}', {
  method: 'POST',
  headers: { Authorization: \`Bearer \${token}\`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ slug: '${product.slug}', scheme: accepts[0].scheme }),
}).then((response) => response.json())

// 3. Repeat the call with the payment
const paid = await fetch(url, {
  headers: { 'X-PAYMENT': header, 'Idempotency-Key': crypto.randomUUID() },
})
const data = await paid.json()
const receipt = JSON.parse(atob(paid.headers.get('X-PAYMENT-RESPONSE') ?? ''))`,
    python: `import base64, json, uuid
import requests

url = "${url}"

# 1. Ask for the price
challenge = requests.get(url)
assert challenge.status_code == 402
accepts = challenge.json()["accepts"]

# 2. Sign the payment (sandbox agent wallet)
header = requests.post(
    "${sign}",
    headers={"Authorization": f"Bearer {token}"},
    json={"slug": "${product.slug}", "scheme": accepts[0]["scheme"]},
).json()["header"]

# 3. Repeat the call with the payment
paid = requests.get(url, headers={"X-PAYMENT": header, "Idempotency-Key": str(uuid.uuid4())})
data = paid.json()
receipt = json.loads(base64.b64decode(paid.headers["X-PAYMENT-RESPONSE"]))`,
  }
}

const LANGUAGES = ['curl', 'typescript', 'python'] as const
const LANGUAGE_LABEL = {
  curl: 'cURL',
  typescript: 'TypeScript',
  python: 'Python',
}

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">{children}</CardContent>
    </Card>
  )
}

/** 30-day usage of one API with the signals a buyer checks before paying */
export function ApiStats({ product }: Readonly<{ product: Product }>) {
  const t = useTranslations('product')
  const format = useFormatter()
  const timeAgo = useTimeAgo()
  const { stats } = product
  const figures = [
    { label: t('statCalls'), value: format.number(stats.calls30d) },
    { label: t('statBuyers'), value: format.number(stats.buyers30d) },
    { label: t('statVolume'), value: formatUsdc(stats.volume30d) },
    {
      label: t('statSuccess'),
      value:
        stats.successRate === null
          ? '—'
          : format.number(stats.successRate, {
              style: 'percent',
              maximumFractionDigits: 1,
            }),
    },
    { label: t('statLastCall'), value: timeAgo(stats.lastCallAt) },
  ]
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <dl className="grid grid-cols-2 divide-x divide-y sm:grid-cols-5 sm:divide-y-0">
        {figures.map((figure) => (
          <div key={figure.label} className="px-4 py-3">
            <dt className="text-xs text-muted-foreground">{figure.label}</dt>
            <dd className="font-mono text-base font-semibold tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center gap-4 border-t px-4 py-3">
        <span className="shrink-0 text-xs text-muted-foreground">{t('trend')}</span>
        <Sparkline values={stats.daily} className="h-8 w-full" />
      </div>
    </div>
  )
}

export function ApiDocs({ product }: Readonly<{ product: Product }>) {
  const t = useTranslations('product')
  const timeAgo = useTimeAgo()
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>('curl')
  const calls = $api.useQuery('get', '/api/marketplace/activity', {
    params: { query: { product: product.slug, limit: 8 } },
  })
  const fields = describeFields(product.sample)
  const samples = codeSamples(product)
  const headers = [
    {
      name: 'X-PAYMENT',
      required: t('afterChallenge'),
      hint: t('headerPayment'),
    },
    {
      name: 'Idempotency-Key',
      required: t('optional'),
      hint: t('headerIdempotency'),
    },
  ]

  return (
    <>
      <Section title={t('howToCall')}>
        <p className="text-muted-foreground">{t('howToCallHint')}</p>
        <div className="flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-xs">
          <span className="font-semibold text-signal">GET</span>
          <CopyableText value={endpointOf(product)} full />
        </div>
        <div>
          <div role="tablist" aria-label={t('codeSamples')} className="flex gap-1 border-b">
            {LANGUAGES.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={language === item}
                className={cn(
                  '-mb-px border-b-2 px-3 py-1.5 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  language === item
                    ? 'border-primary font-medium'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
                onClick={() => setLanguage(item)}
              >
                {LANGUAGE_LABEL[item]}
              </button>
            ))}
          </div>
          <JsonBlock value={samples[language]} className="max-h-96 rounded-t-none" />
        </div>
        <div className="space-y-1.5">
          <p className="font-medium">{t('agentPromptLabel')}</p>
          <CopyBox
            value={t('agentPrompt', {
              name: product.name,
              url: endpointOf(product),
            })}
          />
        </div>
      </Section>

      <Section title={t('request')}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('header')}</TableHead>
              <TableHead>{t('required')}</TableHead>
              <TableHead>{t('descriptionColumn')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {headers.map((header) => (
              <TableRow key={header.name}>
                <TableCell className="font-mono text-xs">{header.name}</TableCell>
                <TableCell className="text-xs whitespace-nowrap">{header.required}</TableCell>
                <TableCell className="text-xs whitespace-normal text-muted-foreground">
                  {header.hint}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="space-y-1.5">
          <p className="font-medium">{t('challenge')}</p>
          <JsonBlock
            value={{
              x402Version: 1,
              error: 'X-PAYMENT header is required',
              accepts: [
                {
                  scheme: 'exact',
                  network: product.network,
                  maxAmountRequired: product.price,
                  asset: product.currency,
                  payTo: product.payTo,
                  resource: product.endpoint,
                },
              ],
            }}
          />
        </div>
      </Section>

      {product.sample ? (
        <Section title={t('response')}>
          {fields.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('field')}</TableHead>
                  <TableHead>{t('type')}</TableHead>
                  <TableHead>{t('example')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fields.map((field) => (
                  <TableRow key={field.path}>
                    <TableCell className="font-mono text-xs">{field.path}</TableCell>
                    <TableCell className="font-mono text-xs text-signal">{field.type}</TableCell>
                    <TableCell className="max-w-64 truncate font-mono text-xs text-muted-foreground">
                      {field.example}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : null}
          <div className="space-y-1.5">
            <p className="font-medium">{t('sampleResponse')}</p>
            <JsonBlock value={product.sample} />
          </div>
        </Section>
      ) : null}

      <Section title={t('recentCalls')}>
        {calls.data && calls.data.data.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('when')}</TableHead>
                <TableHead>{t('payer')}</TableHead>
                <TableHead className="text-right">{t('paid')}</TableHead>
                <TableHead>{t('cache')}</TableHead>
                <TableHead>{t('settlement')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.data.data.map((call) => (
                <TableRow key={call.id}>
                  <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                    {timeAgo(call.createdAt)}
                  </TableCell>
                  <TableCell>
                    <CopyableText value={call.payer} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs whitespace-nowrap tabular-nums">
                    {call.kind === 'credit_call'
                      ? t('creditsPaid', { count: call.creditsUsed })
                      : formatUsdc(call.amount)}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {call.cacheHit ? 'HIT' : 'MISS'}
                  </TableCell>
                  <TableCell>
                    {call.txHash ? (
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldCheckIcon className="size-3.5 text-signal" aria-hidden />
                        <CopyableText value={call.txHash} />
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">{t('creditLedger')}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <p className="text-muted-foreground">{t('noCalls')}</p>
        )}
      </Section>
    </>
  )
}
