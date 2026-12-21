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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { FormField, Mono, NativeSelect, QueryState, StatusBadge } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'
import { formatBps, formatUsdc } from '@/lib/format'

const ADDRESS_PATTERN = '0x[0-9a-fA-F]{40}'
const AMOUNT_PATTERN = String.raw`\d+(\.\d{1,6})?`

function useFeedback(message: string) {
  return {
    onSuccess: () => {
      toast.success(message)
      void invalidate('/api/marketplace/admin', '/api/marketplace/seller')
    },
    onError: (error: unknown) => toast.error(errorMessage(error)),
  }
}

/** Shows the payout address; a provider registered without one can have it set here */
function PayoutAddress({
  value,
  disabled,
  onSave,
}: Readonly<{ value: string; disabled: boolean; onSave: (address: string) => void }>) {
  const t = useTranslations('admin.providers')
  const [draft, setDraft] = useState('')
  if (value) return <Mono value={value} />
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(draft)
      }}
    >
      <Input
        required
        pattern={ADDRESS_PATTERN}
        placeholder="0x…"
        aria-label={t('payoutAddress')}
        className="h-8 w-44 font-mono text-xs"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Button type="submit" size="sm" variant="outline" disabled={disabled}>
        {t('setAddress')}
      </Button>
    </form>
  )
}

function Providers() {
  const t = useTranslations('admin.providers')
  const feedback = useFeedback(t('saved'))
  const query = api.useQuery('get', '/api/marketplace/admin/providers')
  const create = api.useMutation('post', '/api/marketplace/admin/providers')
  const update = api.useMutation('patch', '/api/marketplace/admin/providers/{id}')
  const [form, setForm] = useState({
    name: '',
    contractRef: '',
    sharePercent: '90',
    payoutAddress: '',
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <QueryState query={query} isEmpty={query.data?.data.length === 0}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('contract')}</TableHead>
                  <TableHead className="text-right">{t('share')}</TableHead>
                  <TableHead>{t('payoutAddress')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead className="text-right">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data?.data.map((provider) => (
                  <TableRow key={provider.id}>
                    <TableCell className="font-medium">{provider.name}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {provider.contractRef || '—'}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBps(provider.shareBps)}
                    </TableCell>
                    <TableCell>
                      <PayoutAddress
                        value={provider.payoutAddress}
                        disabled={update.isPending}
                        onSave={(payoutAddress) =>
                          update.mutate(
                            { params: { path: { id: provider.id } }, body: { payoutAddress } },
                            feedback,
                          )
                        }
                      />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={provider.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant={provider.status === 'active' ? 'destructive' : 'outline'}
                        disabled={update.isPending}
                        onClick={() =>
                          update.mutate(
                            {
                              params: { path: { id: provider.id } },
                              body: {
                                status: provider.status === 'active' ? 'suspended' : 'active',
                              },
                            },
                            feedback,
                          )
                        }
                      >
                        {provider.status === 'active' ? t('suspend') : t('reinstate')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </QueryState>
        <form
          className="grid items-end gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_8rem_1.5fr_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate(
              {
                body: {
                  name: form.name,
                  contractRef: form.contractRef || undefined,
                  shareBps: Math.round(Number(form.sharePercent) * 100),
                  payoutAddress: form.payoutAddress || undefined,
                },
              },
              {
                ...feedback,
                onSuccess: () => {
                  feedback.onSuccess()
                  setForm({ name: '', contractRef: '', sharePercent: '90', payoutAddress: '' })
                },
              },
            )
          }}
        >
          <FormField label={t('name')} htmlFor="provider-name">
            <Input
              id="provider-name"
              required
              maxLength={80}
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </FormField>
          <FormField label={t('contract')} htmlFor="provider-contract">
            <Input
              id="provider-contract"
              value={form.contractRef}
              onChange={(event) => setForm({ ...form, contractRef: event.target.value })}
            />
          </FormField>
          <FormField label={t('sharePercent')} htmlFor="provider-share">
            <Input
              id="provider-share"
              type="number"
              min={0}
              max={100}
              step="0.01"
              required
              value={form.sharePercent}
              onChange={(event) => setForm({ ...form, sharePercent: event.target.value })}
            />
          </FormField>
          <FormField label={t('payoutAddress')} htmlFor="provider-payout">
            <Input
              id="provider-payout"
              pattern={ADDRESS_PATTERN}
              placeholder="0x…"
              className="font-mono"
              value={form.payoutAddress}
              onChange={(event) => setForm({ ...form, payoutAddress: event.target.value })}
            />
          </FormField>
          <Button type="submit" disabled={create.isPending}>
            {t('add')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function Datasets() {
  const t = useTranslations('admin.datasets')
  const feedback = useFeedback(t('saved'))
  const query = api.useQuery('get', '/api/marketplace/admin/datasets')
  const providers = api.useQuery('get', '/api/marketplace/admin/providers')
  const create = api.useMutation('post', '/api/marketplace/admin/datasets')
  const setRights = api.useMutation('patch', '/api/marketplace/admin/datasets/{id}/rights')
  const empty = { providerId: '', name: '', acquisitionCost: '', storageRef: '', rights: '' }
  const [form, setForm] = useState(empty)

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <QueryState query={query} isEmpty={query.data?.data.length === 0}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('dataset')}</TableHead>
                  <TableHead>{t('provider')}</TableHead>
                  <TableHead className="text-right">{t('cost')}</TableHead>
                  <TableHead>{t('rights')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead className="text-right">{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {query.data?.data.map((dataset) => (
                  <TableRow key={dataset.id}>
                    <TableCell>
                      <div className="font-medium">{dataset.name}</div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {dataset.storageRef}
                      </div>
                    </TableCell>
                    <TableCell>{dataset.providerName}</TableCell>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">
                      {formatUsdc(dataset.acquisitionCost)}
                    </TableCell>
                    <TableCell className="max-w-56 text-xs text-muted-foreground">
                      {dataset.rights || '—'}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={dataset.rightsStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {dataset.rightsStatus === 'approved' ? null : (
                          <Button
                            size="sm"
                            disabled={setRights.isPending}
                            onClick={() =>
                              setRights.mutate(
                                {
                                  params: { path: { id: dataset.id } },
                                  body: { rightsStatus: 'approved' },
                                },
                                feedback,
                              )
                            }
                          >
                            {t('approve')}
                          </Button>
                        )}
                        {dataset.rightsStatus === 'rejected' ? null : (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={setRights.isPending}
                            onClick={() =>
                              setRights.mutate(
                                {
                                  params: { path: { id: dataset.id } },
                                  body: { rightsStatus: 'rejected' },
                                },
                                feedback,
                              )
                            }
                          >
                            {t('reject')}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </QueryState>
        <form
          className="grid items-end gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-[10rem_1fr_8rem_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault()
            create.mutate(
              { body: { ...form, rights: form.rights || undefined } },
              {
                ...feedback,
                onSuccess: () => {
                  feedback.onSuccess()
                  setForm(empty)
                },
              },
            )
          }}
        >
          <FormField label={t('provider')} htmlFor="dataset-provider">
            <NativeSelect
              id="dataset-provider"
              required
              value={form.providerId}
              onChange={(event) => setForm({ ...form, providerId: event.target.value })}
            >
              <option value="">{t('selectProvider')}</option>
              {providers.data?.data.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label={t('dataset')} htmlFor="dataset-name">
            <Input
              id="dataset-name"
              required
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </FormField>
          <FormField label={t('costUsdc')} htmlFor="dataset-cost">
            <Input
              id="dataset-cost"
              required
              inputMode="decimal"
              pattern={AMOUNT_PATTERN}
              value={form.acquisitionCost}
              onChange={(event) => setForm({ ...form, acquisitionCost: event.target.value })}
            />
          </FormField>
          <FormField label={t('storage')} htmlFor="dataset-storage">
            <Input
              id="dataset-storage"
              required
              placeholder="s3://bucket/file.json"
              value={form.storageRef}
              onChange={(event) => setForm({ ...form, storageRef: event.target.value })}
            />
          </FormField>
          <Button type="submit" disabled={create.isPending}>
            {t('add')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

export default function AdminProvidersPage() {
  return (
    <div className="grid gap-6">
      <Providers />
      <Datasets />
    </div>
  )
}
