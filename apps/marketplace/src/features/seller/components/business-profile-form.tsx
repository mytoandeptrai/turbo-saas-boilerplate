'use client'

import { Button } from '@workspace/ui/components/button'
import { useTranslations } from 'next-intl'

import { BusinessProfileFields } from '@/features/seller/components/business-profile-fields'
import { useBusinessProfileForm } from '@/features/seller/hooks/use-business-profile-form'
import { useUpdateBusiness } from '@/features/seller/hooks/use-update-business'

import type { Schemas } from '@/lib/api'

export function BusinessProfileForm({ business }: Readonly<{ business: Schemas['BusinessDto'] }>) {
  const t = useTranslations('seller.business')
  const update = useUpdateBusiness()
  const form = useBusinessProfileForm({
    name: business.name,
    category: business.category,
    description: business.description,
  })

  return (
    <form
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) =>
        update.mutate(
          { params: { path: { businessId: business.id } }, body: values },
          { onError: form.applyServerErrors },
        ),
      )}
      noValidate
    >
      <BusinessProfileFields control={form.control} idPrefix="profile" />
      <Button type="submit" className="w-fit" disabled={update.isPending}>
        {t('save')}
      </Button>
    </form>
  )
}
