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
import { useRef, useState } from 'react'

import { useUploadProductSheet } from '@/features/seller/hooks/use-upload-product-sheet'
import { getErrorMessage } from '@/lib/api-error'

import type { Schemas } from '@/lib/api'

const HEADER =
  'product_id,name,description,category,tags,product_type,http_method,price,pay_to,upstream_url,upstream_auth_header,upstream_auth_value,dynamic,dynamic_examples,cache_ttl_seconds,active'

function sample(payTo: string): string {
  return `${HEADER}
whale-top,Top Whale Wallets,Largest on-chain holders per token,crypto,whales|holders,api,GET,0.05,${payTo},https://data.signet.example/v1/whales/top,x-api-key,demo-upstream-key,no,,60,yes
token-price,Token Spot Price,Latest USD price of a token by symbol,crypto,price|token,api,GET,0.002,${payTo},https://data.signet.example/v1/price/<SYMBOL>,,,yes,ETH;BTC;USDC,0,yes
flaky-feed,Flaky Feed,Demo feed whose data source always fails,demo,demo,api,GET,0.01,${payTo},https://data.signet.example/v1/fail,,,no,,0,yes
`
}

export function SheetUploadDialog({
  business,
  onClose,
}: Readonly<{
  business: Schemas['ConnectedBusinessDto']
  onClose: () => void
}>) {
  const t = useTranslations('seller.sheet.upload')
  const [csv, setCsv] = useState('')
  // The file chosen last wins; nothing is uploaded while it is still being read
  const [reading, setReading] = useState(false)
  const latestRead = useRef(0)
  const upload = useUploadProductSheet()
  const result = upload.data

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description', { name: business.name })}</DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="file"
              accept=".csv,text/csv"
              aria-label={t('file')}
              className="max-w-xs"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const read = ++latestRead.current
                setReading(true)
                void file
                  .text()
                  .then((text) => {
                    if (read === latestRead.current) setCsv(text)
                  })
                  .finally(() => {
                    if (read === latestRead.current) setReading(false)
                  })
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCsv(sample(business.wallets[0]?.address ?? ''))}
            >
              {t('useSample')}
            </Button>
          </div>
          <Textarea
            aria-label={t('content')}
            className="min-h-48 font-mono text-xs whitespace-pre"
            placeholder={HEADER}
            value={csv}
            onChange={(event) => setCsv(event.target.value)}
          />
          {upload.error ? (
            <p role="alert" className="text-sm text-destructive">
              {getErrorMessage(upload.error)}
            </p>
          ) : null}
          {result ? (
            <div role="status" className="space-y-2 rounded-md border p-3 text-sm">
              <p className="font-medium">
                {result.replaced ? t('accepted', { count: result.accepted }) : t('untouched')}
              </p>
              {result.errors.length > 0 ? (
                <>
                  <p className="text-muted-foreground">
                    {t('rejected', { count: result.errors.length })}
                  </p>
                  <ul className="max-h-48 space-y-1 overflow-y-auto text-destructive">
                    {result.errors.map((issue) => (
                      <li key={`${issue.row}-${issue.message}`}>
                        {t('rowIssue', { row: issue.row })}: {issue.message}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('close')}
          </Button>
          <Button
            disabled={upload.isPending || reading || csv.trim() === ''}
            onClick={() => upload.mutate({ body: { csv } })}
          >
            {upload.isPending ? t('uploading') : t('submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
