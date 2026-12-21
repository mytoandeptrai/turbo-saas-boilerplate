'use client'

import { Button } from '@workspace/ui/components/button'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'

export function RegisterBusinessForm({
  onCreated,
}: Readonly<{ onCreated?: (id: string) => void }>) {
  const t = useTranslations('seller.business')
  const [form, setForm] = useState({ name: '', category: '', description: '' })
  const register = api.useMutation('post', '/api/marketplace/seller/businesses')

  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        register.mutate(
          { body: form },
          {
            onSuccess: (business) => {
              toast.success(t('registered'))
              setForm({ name: '', category: '', description: '' })
              void invalidate('/api/marketplace/seller/businesses', '/api/marketplace/me')
              onCreated?.(business.id)
            },
            onError: (error) => toast.error(errorMessage(error)),
          },
        )
      }}
    >
      <FormField label={t('name')} htmlFor="business-name">
        <Input
          id="business-name"
          required
          maxLength={80}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </FormField>
      <FormField label={t('category')} htmlFor="business-category">
        <Input
          id="business-category"
          maxLength={60}
          value={form.category}
          onChange={(event) => setForm({ ...form, category: event.target.value })}
        />
      </FormField>
      <FormField label={t('descriptionField')} htmlFor="business-description">
        <Textarea
          id="business-description"
          maxLength={500}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
      </FormField>
      <Button type="submit" className="w-fit" disabled={register.isPending}>
        {t('register')}
      </Button>
      <p className="text-xs text-muted-foreground">{t('registerHint')}</p>
    </form>
  )
}
