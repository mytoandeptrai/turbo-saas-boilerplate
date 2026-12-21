'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'

import { FormField } from '@/components/ui-kit'
import { api, errorMessage, queryClient } from '@/lib/api'
import { setSession } from '@/lib/session'

const DEMO_ACCOUNTS = [
  { key: 'buyer', email: 'user@example.com' },
  { key: 'merchant', email: 'merchant@example.com' },
  { key: 'admin', email: 'admin@example.com' },
] as const
const DEMO_PASSWORD = '12345678'

function LoginForm() {
  const t = useTranslations('auth')
  const router = useRouter()
  const next = useSearchParams().get('next')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = api.useMutation('post', '/api/auth/login')

  const submit = (credentials: { email: string; password: string }) => {
    login.mutate(
      { body: credentials },
      {
        onSuccess: (data) => {
          queryClient.clear()
          setSession(data)
          // Only follow same-site relative targets
          router.replace(next?.startsWith('/') && !next.startsWith('//') ? next : '/')
        },
      },
    )
  }

  return (
    <Card className="mx-auto mt-10 w-full max-w-md">
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            submit({ email, password })
          }}
        >
          <FormField label={t('email')} htmlFor="email">
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField>
          <FormField label={t('password')} htmlFor="password">
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </FormField>
          {login.error ? (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(login.error)}
            </p>
          ) : null}
          <Button type="submit" disabled={login.isPending}>
            {login.isPending ? t('signingIn') : t('signIn')}
          </Button>
        </form>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{t('demo')}</p>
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
                {t(`demoAccount.${account.key}`)}
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
