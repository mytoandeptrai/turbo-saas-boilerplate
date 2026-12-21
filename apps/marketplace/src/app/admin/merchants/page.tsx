'use client'

import { Badge } from '@workspace/ui/components/badge'
import { Button } from '@workspace/ui/components/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useFormatter, useTranslations } from 'next-intl'
import { useState } from 'react'
import { toast } from 'sonner'

import { Mono, NativeSelect, QueryState, StatusBadge } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'

const STATUSES = ['pending', 'active', 'suspended'] as const
type Status = (typeof STATUSES)[number]

export default function AdminMerchantsPage() {
  const t = useTranslations('admin.merchants')
  const ts = useTranslations('status')
  const format = useFormatter()
  const [status, setStatus] = useState<Status | ''>('')
  const query = api.useQuery('get', '/api/marketplace/admin/businesses', {
    params: { query: { status: status || undefined } },
  })
  const setBusinessStatus = api.useMutation(
    'patch',
    '/api/marketplace/admin/businesses/{id}/status',
  )

  const change = (id: string, next: 'active' | 'suspended') =>
    setBusinessStatus.mutate(
      { params: { path: { id } }, body: { status: next } },
      {
        onSuccess: () => {
          toast.success(t('updated'))
          void invalidate('/api/marketplace')
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    )

  return (
    <div className="space-y-4">
      <NativeSelect
        aria-label={t('filter')}
        value={status}
        onChange={(event) => setStatus(STATUSES.find((item) => item === event.target.value) ?? '')}
      >
        <option value="">{t('all')}</option>
        {STATUSES.map((item) => (
          <option key={item} value={item}>
            {ts(item)}
          </option>
        ))}
      </NativeSelect>
      <QueryState query={query} isEmpty={query.data?.data.length === 0}>
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('merchant')}</TableHead>
                <TableHead>{t('businessId')}</TableHead>
                <TableHead className="text-right">{t('products')}</TableHead>
                <TableHead>{t('registered')}</TableHead>
                <TableHead>{t('status')}</TableHead>
                <TableHead className="text-right">{t('actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data?.data.map((business) => (
                <TableRow key={business.id}>
                  <TableCell>
                    <div className="flex items-center gap-2 font-medium">
                      {business.name}
                      {business.isCompany ? <Badge>{t('operator')}</Badge> : null}
                    </div>
                    <div className="text-xs text-muted-foreground">{business.category}</div>
                  </TableCell>
                  <TableCell>
                    <Mono value={business.signetBusinessId} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{business.productCount}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format.dateTime(new Date(business.createdAt), { dateStyle: 'medium' })}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={business.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {business.status === 'active' ? null : (
                        <Button
                          size="sm"
                          disabled={setBusinessStatus.isPending}
                          onClick={() => change(business.id, 'active')}
                        >
                          {business.status === 'pending' ? t('approve') : t('reinstate')}
                        </Button>
                      )}
                      {business.status === 'active' && !business.isCompany ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={setBusinessStatus.isPending}
                          onClick={() => change(business.id, 'suspended')}
                        >
                          {t('suspend')}
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </QueryState>
    </div>
  )
}
