'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog'
import { Input } from '@workspace/ui/components/input'
import { Textarea } from '@workspace/ui/components/textarea'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { api, errorMessage, invalidate } from '@/lib/api'

import type { Schemas } from '@/lib/api'

const HEADER =
  'product_id,product_type,name,price,source,upstream_url,provider,provider_share,cost,cache_ttl,stock,credits'

const COMPANY_TEMPLATE = `${HEADER}
onchain-volume,api,On-chain Volume,0.05,A,internal://indexer/volume,,,0.01,3600,,5
hcm-rent,api,HCMC Rental Prices,0.05,B,s3://datasets/dataco/hcm-rent.json,DataCo,,0.004,86400,,
marine-weather,api,Marine Weather,0.02,C,https://api.weatherco.example/v1/marine,WeatherCo,0.9,,60,,
`

const MERCHANT_TEMPLATE = `${HEADER}
canvas-backpack,ecommerce,Canvas Backpack,32,,,,,,,40,
store-status,api,Store Status API,0.01,A,https://shop.example/api/status,,,0,60,,
`

export function CsvImportDialog({
  business,
  onClose,
}: Readonly<{ business: Schemas['BusinessDto']; onClose: () => void }>) {
  const t = useTranslations('seller.products.csv')
  const [csv, setCsv] = useState('')
  const importCsv = api.useMutation(
    'post',
    '/api/marketplace/seller/businesses/{businessId}/products/import',
  )
  const result = importCsv.data

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label={t('file')}
              className="max-w-xs"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void file.text().then(setCsv)
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCsv(business.isCompany ? COMPANY_TEMPLATE : MERCHANT_TEMPLATE)}
            >
              {t('useTemplate')}
            </Button>
          </div>
          <Textarea
            aria-label={t('content')}
            className="min-h-48 font-mono text-xs"
            placeholder={HEADER}
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
          />
          {importCsv.error ? (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(importCsv.error)}
            </p>
          ) : null}
          {result ? (
            <div role="status" className="space-y-2 rounded-md border p-3 text-sm">
              <p className="font-medium">{t('created', { count: result.created })}</p>
              {result.issues.length > 0 ? (
                <ul className="space-y-1 text-destructive">
                  {result.issues.map((issue) => (
                    <li key={`${issue.row}-${issue.message}`}>
                      {t('rowIssue', { row: issue.row })}: {issue.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('close')}
          </Button>
          <Button
            disabled={importCsv.isPending || csv.trim() === ''}
            onClick={() =>
              importCsv.mutate(
                { params: { path: { businessId: business.id } }, body: { csv } },
                {
                  onSuccess: () =>
                    void invalidate('/api/marketplace/seller', '/api/marketplace/products'),
                },
              )
            }
          >
            {importCsv.isPending ? t('importing') : t('import')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
