'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import { Field, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { useTranslations } from 'next-intl'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'

import { ADDRESS_PATTERN } from '@/features/admin/components/providers-table'
import { useCreateProvider } from '@/features/admin/hooks/use-create-provider'
import { applyFieldErrors } from '@/lib/form-errors'

const createProviderSchema = z.object({
  name: z.string().trim().min(1).max(80),
  contractRef: z.string(),
  // A blank field must not be read as 0%
  sharePercent: z.string().trim().min(1).pipe(z.coerce.number<string>().min(0).max(100)),
  payoutAddress: z.union([z.literal(''), z.string().regex(ADDRESS_PATTERN)]),
})

type CreateProviderInput = z.input<typeof createProviderSchema>
type CreateProviderValues = z.output<typeof createProviderSchema>

const FIELDS = ['name', 'contractRef', 'payoutAddress'] as const

export function CreateProviderForm() {
  const t = useTranslations('admin.providers')
  const create = useCreateProvider()

  const { control, handleSubmit, reset, setError } = useForm<
    CreateProviderInput,
    unknown,
    CreateProviderValues
  >({
    resolver: zodResolver(createProviderSchema),
    defaultValues: { name: '', contractRef: '', sharePercent: '90', payoutAddress: '' },
  })

  const onSubmit = (values: CreateProviderValues) => {
    create.mutate(
      {
        body: {
          name: values.name,
          contractRef: values.contractRef || undefined,
          shareBps: Math.round(values.sharePercent * 100),
          payoutAddress: values.payoutAddress || undefined,
        },
      },
      {
        onSuccess: () => reset(),
        onError: (error) => applyFieldErrors(error, setError, FIELDS),
      },
    )
  }

  return (
    <form
      className="grid items-end gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_1.5fr_auto]"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="provider-name">{t('name')}</FieldLabel>
            <Input {...field} id="provider-name" maxLength={80} aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="contractRef"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="provider-contract">{t('contract')}</FieldLabel>
            <Input {...field} id="provider-contract" aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="sharePercent"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="provider-share">{t('sharePercent')}</FieldLabel>
            <Input
              {...field}
              id="provider-share"
              type="number"
              min={0}
              max={100}
              step="0.01"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="payoutAddress"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="provider-payout">{t('payoutAddress')}</FieldLabel>
            <Input
              {...field}
              id="provider-payout"
              placeholder="0x…"
              className="font-mono"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Button type="submit" disabled={create.isPending}>
        {t('add')}
      </Button>
    </form>
  )
}
