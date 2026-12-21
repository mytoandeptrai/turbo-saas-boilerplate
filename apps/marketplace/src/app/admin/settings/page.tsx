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
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField, QueryState } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'

import type { Schemas } from '@/lib/api'

const FIELDS = ['platformFeeBps', 'signetFeeBps', 'commissionBps'] as const

function SettingsForm({ settings }: Readonly<{ settings: Schemas['SettingsDto'] }>) {
  const t = useTranslations('admin.settings')
  // Edited as percentages, stored as basis points
  const [form, setForm] = useState(() =>
    Object.fromEntries(FIELDS.map((field) => [field, String(settings[field] / 100)])),
  )
  const update = api.useMutation('patch', '/api/marketplace/admin/settings')

  return (
    <form
      className="grid max-w-md gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        update.mutate(
          {
            body: Object.fromEntries(
              FIELDS.map((field) => [field, Math.round(Number(form[field]) * 100)]),
            ),
          },
          {
            onSuccess: () => {
              toast.success(t('saved'))
              void invalidate('/api/marketplace/admin/settings')
            },
            onError: (error) => toast.error(errorMessage(error)),
          },
        )
      }}
    >
      {FIELDS.map((field) => (
        <FormField
          key={field}
          label={t(`${field}.label`)}
          htmlFor={field}
          hint={t(`${field}.hint`)}
        >
          <Input
            id={field}
            type="number"
            min={0}
            max={100}
            step="0.01"
            required
            value={form[field]}
            onChange={(event) => setForm({ ...form, [field]: event.target.value })}
          />
        </FormField>
      ))}
      <Button type="submit" className="w-fit" disabled={update.isPending}>
        {t('save')}
      </Button>
    </form>
  )
}

export default function AdminSettingsPage() {
  const t = useTranslations('admin.settings')
  const query = api.useQuery('get', '/api/marketplace/admin/settings')

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={query}>
          {query.data ? <SettingsForm settings={query.data} /> : null}
        </QueryState>
      </CardContent>
    </Card>
  )
}
