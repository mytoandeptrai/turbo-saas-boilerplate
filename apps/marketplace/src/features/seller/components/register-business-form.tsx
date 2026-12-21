'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'

import { BusinessProfileFields } from '@/features/seller/components/business-profile-fields'
import { useBusinessProfileForm } from '@/features/seller/hooks/use-business-profile-form'
import { useRegisterBusiness } from '@/features/seller/hooks/use-register-business'

export function RegisterBusinessForm({
  onCreated,
}: Readonly<{ onCreated?: (id: string) => void }>) {
  const t = useTranslations('seller.business')
  const register = useRegisterBusiness()
  const form = useBusinessProfileForm({ name: '', category: '', description: '' })

  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={form.handleSubmit((values) =>
        register.mutate(
          { body: values },
          {
            onSuccess: (business) => {
              form.reset()
              onCreated?.(business.id)
            },
            onError: form.applyServerErrors,
          },
        ),
      )}
      noValidate
    >
      <BusinessProfileFields control={form.control} idPrefix="business" />
      <Button type="submit" className="w-fit" disabled={register.isPending}>
        {t('register')}
      </Button>
      <p className="text-xs text-muted-foreground">{t('registerHint')}</p>
    </form>
  )
}
