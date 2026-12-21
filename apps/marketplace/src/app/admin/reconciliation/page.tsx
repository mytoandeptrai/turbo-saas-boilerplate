'use client'

import { Button } from '@workspace/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useFormatter, useTranslations } from 'next-intl'
import { toast } from 'sonner'

import { Mono, QueryState } from '@/components/ui-kit'
import { api, errorMessage, invalidate } from '@/lib/api'
import { formatUsdc } from '@/lib/format'

export default function AdminReconciliationPage() {
  const t = useTranslations('admin.reconciliation')
  const format = useFormatter()
  const outstanding = api.useQuery('get', '/api/marketplace/admin/reconciliation')
  const payouts = api.useQuery('get', '/api/marketplace/admin/payouts')
  const pay = api.useMutation('post', '/api/marketplace/admin/providers/{id}/payouts')
  const period = (start: string, end: string) =>
    format.dateTimeRange(new Date(start), new Date(end), { dateStyle: 'medium' })

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('outstanding')}</CardTitle>
          <CardDescription>{t('outstandingHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState
            query={outstanding}
            isEmpty={outstanding.data?.data.length === 0}
            emptyLabel={t('nothingOwed')}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('provider')}</TableHead>
                    <TableHead>{t('period')}</TableHead>
                    <TableHead className="text-right">{t('calls')}</TableHead>
                    <TableHead className="text-right">{t('amount')}</TableHead>
                    <TableHead>{t('payoutAddress')}</TableHead>
                    <TableHead className="text-right">{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {outstanding.data?.data.map((share) => (
                    <TableRow key={share.providerId}>
                      <TableCell className="font-medium">{share.providerName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {period(share.periodStart, share.periodEnd)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {format.number(share.entryCount)}
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatUsdc(share.amount)}
                      </TableCell>
                      <TableCell>
                        <Mono value={share.payoutAddress} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          disabled={pay.isPending}
                          onClick={() =>
                            pay.mutate(
                              { params: { path: { id: share.providerId } } },
                              {
                                onSuccess: (payout) => {
                                  toast.success(
                                    t('paid', {
                                      amount: formatUsdc(payout.amount),
                                      provider: payout.providerName,
                                    }),
                                  )
                                  void invalidate('/api/marketplace/admin')
                                },
                                onError: (error) => toast.error(errorMessage(error)),
                              },
                            )
                          }
                        >
                          {t('pay')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </QueryState>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('history')}</CardTitle>
          <CardDescription>{t('historyHint')}</CardDescription>
        </CardHeader>
        <CardContent>
          <QueryState
            query={payouts}
            isEmpty={payouts.data?.data.length === 0}
            emptyLabel={t('noPayouts')}
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('paidAt')}</TableHead>
                    <TableHead>{t('provider')}</TableHead>
                    <TableHead>{t('period')}</TableHead>
                    <TableHead className="text-right">{t('calls')}</TableHead>
                    <TableHead className="text-right">{t('amount')}</TableHead>
                    <TableHead>{t('txHash')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.data?.data.map((payout) => (
                    <TableRow key={payout.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {format.dateTime(new Date(payout.createdAt), {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{payout.providerName}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {period(payout.periodStart, payout.periodEnd)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {format.number(payout.entryCount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatUsdc(payout.amount)}
                      </TableCell>
                      <TableCell>
                        <Mono value={payout.txHash} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </QueryState>
        </CardContent>
      </Card>
    </div>
  )
}
