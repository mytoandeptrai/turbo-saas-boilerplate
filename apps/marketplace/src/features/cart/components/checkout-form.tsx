'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button, buttonVariants } from '@workspace/ui/components/button'
import { Field, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import Link from 'next/link'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { appPaths } from '@/config/app-paths'
import { useCheckout } from '@/features/cart/hooks/use-checkout'
import { useCurrentUser } from '@/hooks/use-has-role'
import { cartTotal } from '@/lib/cart'
import { applyFieldErrors } from '@/lib/form-errors'
import { formatUsdc } from '@/lib/format'

import type { ConfirmAction } from '@/components/confirm-dialog'
import type { CartLine } from '@/lib/cart'

const checkoutSchema = z.object({
  customerName: z.string().trim().min(1),
  customerEmail: z.email(),
  shippingAddress: z.string().trim().min(1),
})

type CheckoutFormValues = z.infer<typeof checkoutSchema>

const FIELDS = ['customerName', 'customerEmail', 'shippingAddress'] as const

export function CheckoutForm({ lines }: Readonly<{ lines: CartLine[] }>) {
  const t = useTranslations('cart')
  const tf = useTranslations('confirm')
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const user = useCurrentUser()
  const checkout = useCheckout()

  const { control, handleSubmit, setError } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { customerName: '', customerEmail: '', shippingAddress: '' },
  })

  const onSubmit = (values: CheckoutFormValues) => {
    setConfirm({
      title: tf('checkout.title'),
      description: tf('checkout.description', {
        amount: formatUsdc(cartTotal(lines)),
        address: values.shippingAddress,
      }),
      confirmLabel: t('placeOrder'),
      onConfirm: (close) =>
        checkout.mutate(
          {
            body: {
              ...values,
              items: lines.map((line) => ({ slug: line.slug, quantity: line.quantity })),
            },
          },
          {
            onSuccess: close,
            onError: (error) => {
              close()
              applyFieldErrors(error, setError, FIELDS)
            },
          },
        ),
    })
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Controller
        name="customerName"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={field.name}>{t('name')}</FieldLabel>
            <Input
              {...field}
              id={field.name}
              autoComplete="name"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="customerEmail"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={field.name}>{t('email')}</FieldLabel>
            <Input
              {...field}
              id={field.name}
              type="email"
              autoComplete="email"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="shippingAddress"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={field.name}>{t('address')}</FieldLabel>
            <Textarea
              {...field}
              id={field.name}
              autoComplete="street-address"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-sm text-muted-foreground">{t('total')}</span>
        <span className="text-xl font-semibold tabular-nums">{formatUsdc(cartTotal(lines))}</span>
      </div>
      {user ? (
        <Button type="submit" size="lg" disabled={checkout.isPending}>
          {checkout.isPending ? t('placing') : t('placeOrder')}
        </Button>
      ) : (
        <Link
          href={appPaths.auth.login.getHref(appPaths.cart.href)}
          className={buttonVariants({ size: 'lg' })}
        >
          {t('signInToOrder')}
        </Link>
      )}
      <p className="text-xs text-muted-foreground">{t('splitHint')}</p>
      <ConfirmDialog
        action={confirm}
        pending={checkout.isPending}
        onClose={() => setConfirm(null)}
      />
    </form>
  )
}
