'use client'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Input } from '@workspace/ui/components/input'
import { Trash2Icon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'

import { TablePageHeader } from '@/components/table-page-header'
import { appPaths } from '@/config/app-paths'
import { CheckoutForm } from '@/features/cart/components/checkout-form'
import { setQuantity, useCart } from '@/lib/cart'
import { formatUsdc } from '@/lib/format'

export function CartPage() {
  const t = useTranslations('cart')
  const lines = useCart()

  if (lines.length === 0) {
    return (
      <>
        <TablePageHeader title={t('title')} />
        <div className="grid place-items-center gap-3 rounded-md border border-dashed p-12 text-sm text-muted-foreground">
          {t('empty')}
          <Link
            href={appPaths.catalog.getHref({ type: 'ecommerce' })}
            className={buttonVariants({ variant: 'outline' })}
          >
            {t('browse')}
          </Link>
        </div>
      </>
    )
  }

  return (
    <>
      <TablePageHeader title={t('title')} description={t('description')} />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <ul className="divide-y rounded-lg border">
          {lines.map((line) => (
            <li key={line.slug} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-40 flex-1">
                <Link
                  href={appPaths.products.detail.getHref(line.slug)}
                  className="font-medium hover:text-primary"
                >
                  {line.name}
                </Link>
                <div className="text-xs text-muted-foreground">{line.businessName}</div>
              </div>
              <div className="text-sm text-muted-foreground tabular-nums">
                {formatUsdc(line.price)}
              </div>
              <Input
                type="number"
                min={1}
                aria-label={t('quantityOf', { name: line.name })}
                className="w-20"
                value={line.quantity}
                onChange={(event) =>
                  setQuantity(line.slug, Math.max(1, Math.trunc(Number(event.target.value)) || 1))
                }
              />
              <div className="w-28 text-right font-medium tabular-nums">
                {formatUsdc(BigInt(line.price) * BigInt(line.quantity))}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t('remove', { name: line.name })}
                onClick={() => setQuantity(line.slug, 0)}
              >
                <Trash2Icon />
              </Button>
            </li>
          ))}
        </ul>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>{t('checkout')}</CardTitle>
          </CardHeader>
          <CardContent>
            <CheckoutForm lines={lines} />
          </CardContent>
        </Card>
      </div>
    </>
  )
}
