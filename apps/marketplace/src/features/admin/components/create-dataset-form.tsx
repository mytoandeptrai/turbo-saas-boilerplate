'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@workspace/ui/components/button'
import { Field, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@workspace/ui/components/select'
import { useTranslations } from 'next-intl'
import { Controller, useForm } from 'react-hook-form'
import * as z from 'zod'

import { useCreateDataset } from '@/features/admin/hooks/use-create-dataset'
import { applyFieldErrors } from '@/lib/form-errors'

import type { Schemas } from '@/lib/api'

const createDatasetSchema = z.object({
  providerId: z.string().min(1),
  name: z.string().trim().min(1),
  acquisitionCost: z.string().regex(/^\d+(\.\d{1,6})?$/),
  storageRef: z.string().trim().min(1),
})

type CreateDatasetValues = z.infer<typeof createDatasetSchema>

const FIELDS = ['providerId', 'name', 'acquisitionCost', 'storageRef'] as const

export function CreateDatasetForm({
  providers,
}: Readonly<{ providers: Schemas['ProviderDto'][] }>) {
  const t = useTranslations('admin.datasets')
  const providerItems = providers.map((provider) => ({ label: provider.name, value: provider.id }))
  const create = useCreateDataset()

  const { control, handleSubmit, reset, setError } = useForm<CreateDatasetValues>({
    resolver: zodResolver(createDatasetSchema),
    defaultValues: { providerId: '', name: '', acquisitionCost: '', storageRef: '' },
  })

  const onSubmit = (values: CreateDatasetValues) => {
    create.mutate(
      { body: values },
      {
        onSuccess: () => reset(),
        onError: (error) => applyFieldErrors(error, setError, FIELDS),
      },
    )
  }

  return (
    <form
      className="grid items-end gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_8rem_1fr_auto]"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <Controller
        name="providerId"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="dataset-provider">{t('provider')}</FieldLabel>
            <Select items={providerItems} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                id="dataset-provider"
                className="w-full"
                aria-invalid={fieldState.invalid}
              >
                <SelectValue placeholder={t('selectProvider')} />
              </SelectTrigger>
              <SelectContent>
                {providerItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="dataset-name">{t('dataset')}</FieldLabel>
            <Input {...field} id="dataset-name" aria-invalid={fieldState.invalid} />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="acquisitionCost"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="dataset-cost">{t('costUsdc')}</FieldLabel>
            <Input
              {...field}
              id="dataset-cost"
              inputMode="decimal"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="storageRef"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor="dataset-storage">{t('storage')}</FieldLabel>
            <Input
              {...field}
              id="dataset-storage"
              placeholder="s3://bucket/file.json"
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
