'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { Field, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { ShieldCheckIcon, ShoppingBagIcon, StoreIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'

import { useLogin } from '@/features/auth/hooks/use-login'
import { getErrorMessage } from '@/lib/api-error'
import { applyFieldErrors } from '@/lib/form-errors'

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

type LoginFormValues = z.infer<typeof loginSchema>

const FIELDS = ['email', 'password'] as const

const DEMO_ACCOUNTS = [
  { key: 'buyer', email: 'user@example.com', icon: ShoppingBagIcon },
  { key: 'merchant', email: 'merchant@example.com', icon: StoreIcon },
  { key: 'admin', email: 'admin@example.com', icon: ShieldCheckIcon },
] as const
const DEMO_PASSWORD = '12345678'

export function LoginForm() {
  const t = useTranslations('auth')
  const login = useLogin()

  const { control, handleSubmit, setError } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const submit = (credentials: LoginFormValues) => {
    login.mutate(
      { body: credentials },
      { onError: (error) => applyFieldErrors(error, setError, FIELDS) },
    )
  }

  return (
    <Card className="w-full py-8 shadow-lg">
      <CardHeader className="justify-items-center gap-2 text-center">
        <span className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <StoreIcon className="size-6" aria-hidden />
        </span>
        <CardTitle className="text-2xl">{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form className="grid gap-4" onSubmit={handleSubmit(submit)} noValidate>
          <Controller
            name="email"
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
            name="password"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid} className="gap-1.5">
                <FieldLabel htmlFor={field.name}>{t('password')}</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          {login.error ? (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(login.error)}
            </p>
          ) : null}
          <Button type="submit" size="lg" className="mt-2" disabled={login.isPending}>
            {login.isPending ? t('signingIn') : t('signIn')}
          </Button>
        </form>
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t('demo')}
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.key}
                type="button"
                variant="outline"
                size="sm"
                disabled={login.isPending}
                onClick={() => submit({ email: account.email, password: DEMO_PASSWORD })}
              >
                <account.icon aria-hidden />
                {t(`demoAccount.${account.key}`)}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
