'use client'

import { Button, buttonVariants } from '@workspace/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@workspace/ui/components/card'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { Trash2Icon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField, PageHeader } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'
import { cartTotal, clearCart, setQuantity, useCart } from '@/lib/cart'
import { formatUsdc } from '@/lib/format'
import { useSession } from '@/lib/session'

export default function CartPage() {
  const t = useTranslations('cart')
  const router = useRouter()
  const session = useSession()
  const lines = useCart()
  const [form, setForm] = useState({ customerName: '', customerEmail: '', shippingAddress: '' })
  const checkout = api.useMutation('post', '/api/marketplace/orders')

  if (lines.length === 0) {
    return (
      <>
        <PageHeader title={t('title')} />
        <div className="grid place-items-center gap-3 rounded-md border border-dashed p-12 text-sm text-muted-foreground">
          {t('empty')}
          <Link href="/?type=ecommerce" className={buttonVariants({ variant: 'outline' })}>
            {t('browse')}
          </Link>
        </div>
      </>
    )
  }

  const submit = () => {
    checkout.mutate(
      {
        body: {
          ...form,
          items: lines.map((line) => ({ slug: line.slug, quantity: line.quantity })),
        },
      },
      {
        onSuccess: (result) => {
          clearCart()
          void invalidate('/api/marketplace/orders')
          toast.success(t('ordersCreated', { count: result.data.length }))
          router.push('/orders')
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )
  }

  return (
    <>
      <PageHeader title={t('title')} description={t('description')} />
      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <ul className="divide-y rounded-lg border">
          {lines.map((line) => (
            <li key={line.slug} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-40 flex-1">
                <Link href={`/products/${line.slug}`} className="font-medium hover:text-primary">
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
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                submit()
              }}
            >
              <FormField label={t('name')} htmlFor="customerName">
                <Input
                  id="customerName"
                  required
                  autoComplete="name"
                  value={form.customerName}
                  onChange={(event) => setForm({ ...form, customerName: event.target.value })}
                />
              </FormField>
              <FormField label={t('email')} htmlFor="customerEmail">
                <Input
                  id="customerEmail"
                  type="email"
                  required
                  autoComplete="email"
                  value={form.customerEmail}
                  onChange={(event) => setForm({ ...form, customerEmail: event.target.value })}
                />
              </FormField>
              <FormField label={t('address')} htmlFor="shippingAddress">
                <Textarea
                  id="shippingAddress"
                  required
                  autoComplete="street-address"
                  value={form.shippingAddress}
                  onChange={(event) => setForm({ ...form, shippingAddress: event.target.value })}
                />
              </FormField>
              <div className="flex items-center justify-between border-t pt-4">
                <span className="text-sm text-muted-foreground">{t('total')}</span>
                <span className="text-xl font-semibold tabular-nums">
                  {formatUsdc(cartTotal(lines))}
                </span>
              </div>
              {session ? (
                <Button type="submit" size="lg" disabled={checkout.isPending}>
                  {checkout.isPending ? t('placing') : t('placeOrder')}
                </Button>
              ) : (
                <Link href="/login?next=/cart" className={buttonVariants({ size: 'lg' })}>
                  {t('signInToOrder')}
                </Link>
              )}
              <p className="text-xs text-muted-foreground">{t('splitHint')}</p>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
