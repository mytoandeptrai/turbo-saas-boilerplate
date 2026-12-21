'use client'

import { Button } from '@workspace/ui/components/button'
import { Field, FieldDescription, FieldLabel } from '@workspace/ui/components/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@workspace/ui/components/input-group'
import {
  BotIcon,
  EyeIcon,
  EyeOffIcon,
  FileSpreadsheetIcon,
  KeyRoundIcon,
  LockIcon,
  PlugIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { useConnectSignet } from '@/features/seller/hooks/use-connect-signet'
import { getErrorMessage } from '@/lib/api-error'

const STEPS = [
  { key: 'connect', icon: PlugIcon },
  { key: 'upload', icon: FileSpreadsheetIcon },
  { key: 'sell', icon: BotIcon },
] as const

/** Shown while no business is connected: the key form next to what happens after it */
export function SignetConnectCard() {
  const t = useTranslations('seller.settings')
  const [apiKey, setApiKey] = useState('')
  const [visible, setVisible] = useState(false)
  const connect = useConnectSignet()

  return (
    <section className="relative grid overflow-hidden rounded-xl border bg-card lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="relative flex flex-col gap-6 p-6 md:p-10">
        <div className="flex flex-col gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <PlugIcon className="size-5" aria-hidden />
          </span>
          <h2 className="text-2xl font-semibold tracking-tight text-balance">{t('title')}</h2>
          <p className="max-w-lg text-sm text-pretty text-muted-foreground">{t('description')}</p>
        </div>

        <form
          className="grid max-w-lg gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            connect.mutate({ body: { apiKey: apiKey.trim() } }, { onSuccess: () => setApiKey('') })
          }}
        >
          <Field className="gap-1.5">
            <FieldLabel htmlFor="signet-api-key">{t('apiKey')}</FieldLabel>
            <InputGroup className="h-10">
              <InputGroupAddon>
                <KeyRoundIcon aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                id="signet-api-key"
                type={visible ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
                placeholder="sk_test_…"
                value={apiKey}
                aria-invalid={connect.error ? true : undefined}
                onChange={(event) => setApiKey(event.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label={visible ? t('hideKey') : t('showKey')}
                  onClick={() => setVisible((shown) => !shown)}
                >
                  {visible ? <EyeOffIcon /> : <EyeIcon />}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription className="flex items-start gap-1.5 text-xs">
              <LockIcon className="mt-0.5 size-3 shrink-0" aria-hidden />
              {t('apiKeyHint')}
            </FieldDescription>
          </Field>
          {connect.error ? (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(connect.error)}
            </p>
          ) : null}
          <div>
            <Button type="submit" size="lg" disabled={connect.isPending || apiKey.trim() === ''}>
              <PlugIcon aria-hidden />
              {connect.isPending ? t('connecting') : t('connect')}
            </Button>
          </div>
        </form>
      </div>

      <div className="relative border-t bg-muted/40 p-6 md:p-10 lg:border-t-0 lg:border-l">
        <h3 className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
          {t('howItWorks')}
        </h3>
        <ol className="mt-5 flex flex-col">
          {STEPS.map((step, index) => (
            <li key={step.key} className="relative flex gap-4 pb-7 last:pb-0">
              {index < STEPS.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute top-9 bottom-0 left-[1.0625rem] w-px bg-border"
                />
              ) : null}
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full border bg-background text-primary">
                <step.icon className="size-4" aria-hidden />
              </span>
              <div className="flex flex-col gap-1 pt-1">
                <p className="text-sm font-medium">{t(`steps.${step.key}.title`)}</p>
                <p className="text-sm text-pretty text-muted-foreground">
                  {t(`steps.${step.key}.hint`)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
