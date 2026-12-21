'use client'

import { Badge } from '@workspace/ui/components/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@workspace/ui/components/table'
import { useFormatter, useTranslations } from 'next-intl'

import { Mono, StatusBadge } from '@/components/ui-kit'
import { formatUsdc } from '@/lib/format'

import type { Schemas } from '@/lib/api'

/** `accounting` adds the marketplace revenue, cost and fee columns (admin view) */
export function TransactionTable({
  transactions,
  accounting = false,
  showBusiness = false,
}: Readonly<{
  transactions: Schemas['TransactionDto'][]
  accounting?: boolean
  showBusiness?: boolean
}>) {
  const t = useTranslations('transactions')
  const format = useFormatter()

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('time')}</TableHead>
            <TableHead>{t('kind')}</TableHead>
            <TableHead>{t('product')}</TableHead>
            {showBusiness ? <TableHead>{t('merchant')}</TableHead> : null}
            <TableHead>{t('payer')}</TableHead>
            <TableHead className="text-right">{t('amount')}</TableHead>
            {accounting ? (
              <>
                <TableHead className="text-right">{t('revenue')}</TableHead>
                <TableHead className="text-right">{t('costs')}</TableHead>
                <TableHead className="text-right">{t('signetFee')}</TableHead>
              </>
            ) : null}
            <TableHead>{t('status')}</TableHead>
            <TableHead>{t('txHash')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction) => {
            const costs = transaction.costs.reduce((sum, cost) => sum + BigInt(cost.amount), 0n)
            return (
              <TableRow key={transaction.id}>
                <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                  {format.dateTime(new Date(transaction.createdAt), {
                    dateStyle: 'short',
                    timeStyle: 'short',
                  })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline">{t(`kindLabel.${transaction.kind}`)}</Badge>
                    {transaction.source ? (
                      <Badge variant="secondary">{transaction.source}</Badge>
                    ) : null}
                    {transaction.cacheHit ? <Badge variant="secondary">{t('cache')}</Badge> : null}
                  </div>
                </TableCell>
                <TableCell className="max-w-48 truncate">
                  {transaction.productName ?? '—'}
                </TableCell>
                {showBusiness ? (
                  <TableCell className="max-w-40 truncate">{transaction.businessName}</TableCell>
                ) : null}
                <TableCell>
                  <Mono value={transaction.payer} />
                </TableCell>
                <TableCell className="text-right whitespace-nowrap tabular-nums">
                  {transaction.creditsUsed > 0
                    ? t('credits', { count: transaction.creditsUsed })
                    : formatUsdc(transaction.amount)}
                </TableCell>
                {accounting ? (
                  <>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">
                      {formatUsdc(transaction.revenue)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">
                      {formatUsdc(costs)}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap tabular-nums">
                      {formatUsdc(transaction.signetFee)}
                    </TableCell>
                  </>
                ) : null}
                <TableCell>
                  <span title={transaction.failureReason ?? undefined}>
                    <StatusBadge status={transaction.status} />
                  </span>
                </TableCell>
                <TableCell>
                  <Mono value={transaction.txHash} />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
