'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'

import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

const LINE_MS = 650
const HOLD_LINES = 6

/** Replays an agent buying from several data APIs, with the real names and prices of the catalog */
export function AgentTerminal({
  products,
}: Readonly<{ products: Schemas['CatalogProductDto'][] }>) {
  const t = useTranslations('catalog')
  const total = products.reduce((sum, product) => sum + BigInt(product.price), 0n)
  const lines = [
    {
      key: 'task',
      node: (
        <>
          <span className="text-signal">$</span> agent run "{t('demoTask')}"
        </>
      ),
    },
    {
      key: 'discover',
      node: (
        <span className="text-muted-foreground">
          GET /api/marketplace/products → {t('demoMatches', { count: products.length })}
        </span>
      ),
    },
    ...products.flatMap((product) => [
      {
        key: `${product.slug}-402`,
        node: (
          <>
            GET /gateway/{product.slug}{' '}
            <span className="text-amber-600 dark:text-amber-400">402</span>{' '}
            <span className="text-muted-foreground">{formatUsdc(product.price)}</span>
          </>
        ),
      },
      {
        key: `${product.slug}-200`,
        node: (
          <>
            {'  '}X-PAYMENT ✓ <span className="text-signal">200 OK</span>{' '}
            <span className="text-muted-foreground">{t('demoReceipt')}</span>
          </>
        ),
      },
    ]),
    {
      key: 'total',
      node: (
        <span className="text-signal">
          ✓ {t('demoTotal', { count: products.length, total: formatUsdc(total) })}
        </span>
      ),
    },
  ]

  const [shown, setShown] = useState(1)
  const cycle = lines.length + HOLD_LINES
  useEffect(() => {
    const timer = setInterval(() => setShown((count) => (count % cycle) + 1), LINE_MS)
    return () => clearInterval(timer)
  }, [cycle])
  const visible = Math.min(shown, lines.length)

  return (
    <div
      aria-hidden
      className="self-center overflow-hidden rounded-lg border bg-background/80 shadow-lg backdrop-blur"
    >
      <div className="flex items-center gap-1.5 border-b px-3 py-2">
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="size-2.5 rounded-full bg-muted-foreground/30" />
        <span className="ml-2 font-mono text-xs text-muted-foreground">agent · x402</span>
      </div>
      {/* Fixed height for the full script so the hero does not jump while lines appear */}
      <div
        className="space-y-1 p-4 font-mono text-xs leading-relaxed"
        style={{ minHeight: `${lines.length * 1.5 + 2.5}rem` }}
      >
        {lines.slice(0, visible).map((line) => (
          <div key={line.key} className="animate-rise truncate whitespace-pre">
            {line.node}
          </div>
        ))}
        {visible < lines.length ? (
          <span className="inline-block h-3.5 w-1.5 animate-caret bg-foreground align-middle" />
        ) : null}
      </div>
    </div>
  )
}
