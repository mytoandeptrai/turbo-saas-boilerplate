'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'

import { useUpdateSettings } from '@/features/admin/hooks/use-update-settings'
import { applyFieldErrors } from '@/lib/form-errors'

import type { Schemas } from '@/lib/api'

const FIELDS = ['platformFeeBps', 'signetFeeBps', 'commissionBps'] as const

// Edited as percentages, stored as basis points
// A blank field must not be read as 0%
const percent = z.string().trim().min(1).pipe(z.coerce.number<string>().min(0).max(100))

const settingsSchema = z.object({
  platformFeeBps: percent,
  signetFeeBps: percent,
  commissionBps: percent,
})

type SettingsFormInput = z.input<typeof settingsSchema>
type SettingsFormValues = z.output<typeof settingsSchema>

export function SettingsForm({ settings }: Readonly<{ settings: Schemas['SettingsDto'] }>) {
  const t = useTranslations('admin.settings')
  const update = useUpdateSettings()

  const { control, handleSubmit, setError } = useForm<
    SettingsFormInput,
    unknown,
    SettingsFormValues
  >({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      platformFeeBps: String(settings.platformFeeBps / 100),
      signetFeeBps: String(settings.signetFeeBps / 100),
      commissionBps: String(settings.commissionBps / 100),
    },
  })

  const onSubmit = (values: SettingsFormValues) => {
    update.mutate(
      {
        body: {
          platformFeeBps: Math.round(values.platformFeeBps * 100),
          signetFeeBps: Math.round(values.signetFeeBps * 100),
          commissionBps: Math.round(values.commissionBps * 100),
        },
      },
      { onError: (error) => applyFieldErrors(error, setError, FIELDS) },
    )
  }

  return (
    <form className="grid max-w-md gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      {FIELDS.map((name) => (
        <Controller
          key={name}
          name={name}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className="gap-1.5">
              <FieldLabel htmlFor={field.name}>{t(`${name}.label`)}</FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="number"
                min={0}
                max={100}
                step="0.01"
                aria-invalid={fieldState.invalid}
              />
              <FieldDescription className="text-xs">{t(`${name}.hint`)}</FieldDescription>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      ))}
      <Button type="submit" className="w-fit" disabled={update.isPending}>
        {t('save')}
      </Button>
    </form>
  )
}
