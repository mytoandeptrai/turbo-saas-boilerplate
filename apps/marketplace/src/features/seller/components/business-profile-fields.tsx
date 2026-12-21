'use client'

import { Field, FieldError, FieldLabel } from '@workspace/ui/components/field'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { Controller } from 'react-hook-form'

import type { BusinessProfileValues } from '@/features/seller/hooks/use-business-profile-form'
import type { Control } from 'react-hook-form'

export function BusinessProfileFields({
  control,
  idPrefix,
}: Readonly<{ control: Control<BusinessProfileValues>; idPrefix: string }>) {
  const t = useTranslations('seller.business')

  return (
    <>
      <Controller
        name="name"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={`${idPrefix}-name`}>{t('name')}</FieldLabel>
            <Input
              {...field}
              id={`${idPrefix}-name`}
              maxLength={80}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="category"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={`${idPrefix}-category`}>{t('category')}</FieldLabel>
            <Input
              {...field}
              id={`${idPrefix}-category`}
              maxLength={60}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
      <Controller
        name="description"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="gap-1.5">
            <FieldLabel htmlFor={`${idPrefix}-description`}>{t('descriptionField')}</FieldLabel>
            <Textarea
              {...field}
              id={`${idPrefix}-description`}
              maxLength={500}
              aria-invalid={fieldState.invalid}
            />
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />
    </>
  )
}
